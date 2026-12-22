// Skrót zapasów do spisu modułów: ta sama lista zakupów co w zakładce Zapasy
import { zakupyLista } from './dieta.js';
export const restock = ctx => zakupyLista(ctx);
