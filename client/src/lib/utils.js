import { clsx } from 'clsx';
import { twMerge } from 'tailwind-merge';

export function cn(...inputs) {
  return twMerge(clsx(inputs));
}

export function formatCurrency(value) {
  return new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(value);
}

export function getCurrentMonthYear() {
  const now = new Date();
  return { year: now.getFullYear(), month: now.getMonth() + 1 };
}

export function getMonthName(month) {
  return new Date(2000, month - 1, 1).toLocaleString('pt-BR', { month: 'long' });
}

export const CATEGORIES = ['SERVIDOR', 'DOMÍNIO', 'STREAMING', 'OUTRO'];
export const BILL_TYPES = ['FIXA', 'UNICA'];
