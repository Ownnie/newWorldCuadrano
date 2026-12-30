import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication } from '@nestjs/common';
import { randomUUID } from 'node:crypto';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import request from 'supertest';
import { App } from 'supertest/types.js';
import { AppModule } from '../src/app.module.js';
import { prisma } from '../src/lib/prisma.js';

const origins = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../origins');

function csv(folder: 'sent' | 'received' | 'invoices', name: string) {
  return path.join(origins, folder, name);
}

describe('Cuadrano API (e2e)', () => {
  let app: INestApplication<App>;

  beforeAll(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleFixture.createNestApplication();
    await app.init();
  });

  afterAll(async () => {
    await app.close();
    await prisma.$disconnect();
  });

  it('rechaza un CSV inválido y no deja una verificación parcial', async () => {
    const before = await prisma.verificaciones.count();
    const response = await request(app.getHttpServer())
      .post('/api/verifications')
      .set('Idempotency-Key', randomUUID())
      .field('nombre', 'Importacion invalida')
      .attach('pedidos', Buffer.from('pedido_id,producto_id,cantidad\nPED-100,PROD-A,0\n'), 'pedidos.csv')
      .attach('entregas', csv('received', 'igualdad.csv'))
      .attach('facturas', csv('invoices', 'igualdad.csv'));

    expect(response.status).toBe(400);
    expect(response.body.errors).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          archivo: 'pedidos.csv',
          fila: 2,
          campo: 'cantidad',
        }),
      ]),
    );
    expect(await prisma.verificaciones.count()).toBe(before);
  });

  it('importa, reutiliza la misma clave y rechaza otro contenido', async () => {
    const key = randomUUID();
    const created = await request(app.getHttpServer())
      .post('/api/verifications')
      .set('Idempotency-Key', key)
      .field('nombre', 'E2E igualdad')
      .attach('pedidos', csv('sent', 'igualdad.csv'))
      .attach('entregas', csv('received', 'igualdad.csv'))
      .attach('facturas', csv('invoices', 'igualdad.csv'));

    expect(created.status).toBe(201);
    expect(created.body.nombre).toBe('E2E igualdad');

    const replay = await request(app.getHttpServer())
      .post('/api/verifications')
      .set('Idempotency-Key', key)
      .field('nombre', 'E2E igualdad')
      .attach('pedidos', csv('sent', 'igualdad.csv'))
      .attach('entregas', csv('received', 'igualdad.csv'))
      .attach('facturas', csv('invoices', 'igualdad.csv'));

    expect(replay.status).toBe(200);
    expect(replay.body.id).toBe(created.body.id);

    const conflict = await request(app.getHttpServer())
      .post('/api/verifications')
      .set('Idempotency-Key', key)
      .field('nombre', 'Otro contenido')
      .attach('pedidos', csv('sent', 'igualdad.csv'))
      .attach('entregas', csv('received', 'igualdad.csv'))
      .attach('facturas', csv('invoices', 'igualdad.csv'));

    expect(conflict.status).toBe(409);

    const cases = await request(app.getHttpServer()).get(
      `/api/verifications/${created.body.id}/cases`,
    );
    expect(cases.status).toBe(200);
    expect(cases.body.total).toBe(0);
  });

  it('registra una diferencia y solo una resolución concurrente gana', async () => {
    const created = await request(app.getHttpServer())
      .post('/api/verifications')
      .set('Idempotency-Key', randomUUID())
      .field('nombre', 'E2E entrega parcial')
      .attach('pedidos', csv('sent', 'entrega-parcial.csv'))
      .attach('entregas', csv('received', 'entrega-parcial.csv'))
      .attach('facturas', csv('invoices', 'entrega-parcial.csv'));

    expect(created.status).toBe(201);

    const list = await request(app.getHttpServer()).get(
      `/api/verifications/${created.body.id}/cases`,
    );
    expect(list.body.total).toBe(1);
    const caseId = list.body.items[0].id as string;
    const version = list.body.items[0].version as number;

    const [first, second] = await Promise.all([
      request(app.getHttpServer())
        .post(`/api/cases/${caseId}/close`)
        .send({ explanation: 'La entrega parcial ya fue revisada.', version }),
      request(app.getHttpServer())
        .post(`/api/cases/${caseId}/close`)
        .send({ explanation: 'La entrega parcial ya fue revisada.', version }),
    ]);

    const statuses = [first.status, second.status].sort((left, right) => left - right);
    expect(statuses).toEqual([201, 409]);

    const detail = await request(app.getHttpServer()).get(`/api/cases/${caseId}`);
    expect(detail.body.estado).toBe('CLOSED');
    expect(detail.body.eventos.map((event: { accion: string }) => event.accion)).toEqual([
      'CREATED',
      'CLOSED',
    ]);
  });
});
