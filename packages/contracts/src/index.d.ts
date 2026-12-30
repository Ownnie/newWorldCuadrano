import { z } from 'zod';
export declare const closeCaseSchema: z.ZodObject<{
    explanation: z.ZodString;
    version: z.ZodNumber;
}, "strip", z.ZodTypeAny, {
    explanation: string;
    version: number;
}, {
    explanation: string;
    version: number;
}>;
export declare const caseListItemSchema: z.ZodObject<{
    id: z.ZodString;
    pedido_id: z.ZodString;
    producto_id: z.ZodString;
    cantidad_pedida: z.ZodNullable<z.ZodNumber>;
    cantidad_entregada: z.ZodNullable<z.ZodNumber>;
    cantidad_facturada: z.ZodNullable<z.ZodNumber>;
    motivo: z.ZodString;
    estado: z.ZodEnum<["OPEN", "CLOSED"]>;
    version: z.ZodNumber;
}, "strip", z.ZodTypeAny, {
    version: number;
    id: string;
    pedido_id: string;
    producto_id: string;
    cantidad_pedida: number | null;
    cantidad_entregada: number | null;
    cantidad_facturada: number | null;
    motivo: string;
    estado: "OPEN" | "CLOSED";
}, {
    version: number;
    id: string;
    pedido_id: string;
    producto_id: string;
    cantidad_pedida: number | null;
    cantidad_entregada: number | null;
    cantidad_facturada: number | null;
    motivo: string;
    estado: "OPEN" | "CLOSED";
}>;
export declare const caseListResponseSchema: z.ZodObject<{
    items: z.ZodArray<z.ZodObject<{
        id: z.ZodString;
        pedido_id: z.ZodString;
        producto_id: z.ZodString;
        cantidad_pedida: z.ZodNullable<z.ZodNumber>;
        cantidad_entregada: z.ZodNullable<z.ZodNumber>;
        cantidad_facturada: z.ZodNullable<z.ZodNumber>;
        motivo: z.ZodString;
        estado: z.ZodEnum<["OPEN", "CLOSED"]>;
        version: z.ZodNumber;
    }, "strip", z.ZodTypeAny, {
        version: number;
        id: string;
        pedido_id: string;
        producto_id: string;
        cantidad_pedida: number | null;
        cantidad_entregada: number | null;
        cantidad_facturada: number | null;
        motivo: string;
        estado: "OPEN" | "CLOSED";
    }, {
        version: number;
        id: string;
        pedido_id: string;
        producto_id: string;
        cantidad_pedida: number | null;
        cantidad_entregada: number | null;
        cantidad_facturada: number | null;
        motivo: string;
        estado: "OPEN" | "CLOSED";
    }>, "many">;
    page: z.ZodNumber;
    pageSize: z.ZodNumber;
    total: z.ZodNumber;
}, "strip", z.ZodTypeAny, {
    items: {
        version: number;
        id: string;
        pedido_id: string;
        producto_id: string;
        cantidad_pedida: number | null;
        cantidad_entregada: number | null;
        cantidad_facturada: number | null;
        motivo: string;
        estado: "OPEN" | "CLOSED";
    }[];
    page: number;
    pageSize: number;
    total: number;
}, {
    items: {
        version: number;
        id: string;
        pedido_id: string;
        producto_id: string;
        cantidad_pedida: number | null;
        cantidad_entregada: number | null;
        cantidad_facturada: number | null;
        motivo: string;
        estado: "OPEN" | "CLOSED";
    }[];
    page: number;
    pageSize: number;
    total: number;
}>;
export type CaseListItem = z.infer<typeof caseListItemSchema>;
export type CaseListResponse = z.infer<typeof caseListResponseSchema>;
export type CloseCaseInput = z.infer<typeof closeCaseSchema>;
