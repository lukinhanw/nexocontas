import { useState, useEffect, useCallback } from 'react';
import { api } from '@/lib/api';
import { formatCurrency, getCurrentMonthYear, getMonthName } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { toast } from '@/hooks/useToast';
import { ChevronLeft, ChevronRight, Check, X } from 'lucide-react';

export default function Payments() {
  const now = getCurrentMonthYear();
  const [year, setYear] = useState(now.year);
  const [month, setMonth] = useState(now.month);
  const [bills, setBills] = useState([]);
  const [payments, setPayments] = useState([]);
  const [summary, setSummary] = useState(null);
  const [loading, setLoading] = useState(true);

  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      const [billsData, paymentsData, summaryData] = await Promise.all([
        api.get('/bills?active=1'),
        api.get(`/payments/month?year=${year}&month=${month}`),
        api.get(`/payments/summary?year=${year}&month=${month}`),
      ]);
      setBills(billsData);
      setPayments(paymentsData);
      setSummary(summaryData);
    } catch (err) {
      toast({ title: 'Erro', description: err.message, variant: 'destructive' });
    } finally {
      setLoading(false);
    }
  }, [year, month]);

  useEffect(() => { fetchData(); }, [fetchData]);

  function prevMonth() {
    if (month === 1) { setMonth(12); setYear((y) => y - 1); }
    else setMonth((m) => m - 1);
  }
  function nextMonth() {
    if (month === 12) { setMonth(1); setYear((y) => y + 1); }
    else setMonth((m) => m + 1);
  }

  const paidIds = new Set(payments.map((p) => p.bill_id));

  async function toggle(bill) {
    try {
      if (paidIds.has(bill.id)) {
        await api.post('/payments/unmark', { bill_id: bill.id, year, month });
        toast({ title: 'Desmarcado', description: `${bill.name} marcado como pendente.` });
      } else {
        await api.post('/payments/mark', { bill_id: bill.id, year, month });
        toast({ title: 'Pago!', description: `${bill.name} marcado como pago.` });
      }
      fetchData();
    } catch (err) {
      toast({ title: 'Erro', description: err.message, variant: 'destructive' });
    }
  }

  return (
    <div className="space-y-6 max-w-5xl">
      <div className="flex items-center justify-between gap-3 flex-wrap">
        <h1 className="text-xl font-bold tracking-tight">Pagamentos</h1>
        <div className="flex items-center gap-2">
          <Button variant="outline" size="icon" onClick={prevMonth}>
            <ChevronLeft className="h-4 w-4" />
          </Button>
          <span className="text-sm font-medium w-36 text-center capitalize">
            {getMonthName(month)} {year}
          </span>
          <Button variant="outline" size="icon" onClick={nextMonth}>
            <ChevronRight className="h-4 w-4" />
          </Button>
        </div>
      </div>

      {/* Summary Bar */}
      {summary && (
        <div className="grid grid-cols-3 border">
          <div className="px-4 py-4 border-r">
            <p className="text-xs text-muted-foreground uppercase tracking-wider">Total</p>
            <p className="text-xl font-bold mt-1">{formatCurrency(summary.total)}</p>
          </div>
          <div className="px-4 py-4 border-r">
            <p className="text-xs text-muted-foreground uppercase tracking-wider">Pago</p>
            <p className="text-xl font-bold mt-1">{formatCurrency(summary.paid)}</p>
          </div>
          <div className="px-4 py-4">
            <p className="text-xs text-muted-foreground uppercase tracking-wider">Pendente</p>
            <p className="text-xl font-bold mt-1">{formatCurrency(summary.pending)}</p>
          </div>
        </div>
      )}

      {/* Progress */}
      {summary && (
        <div className="space-y-1.5">
          <div className="flex justify-between text-xs text-muted-foreground">
            <span>{summary.paidCount} de {summary.totalCount} pagas</span>
            <span>{summary.total > 0 ? Math.round((summary.paid / summary.total) * 100) : 0}%</span>
          </div>
          <div className="h-1.5 bg-muted w-full">
            <div
              className="h-1.5 bg-foreground transition-all"
              style={{ width: `${summary.total > 0 ? (summary.paid / summary.total) * 100 : 0}%` }}
            />
          </div>
        </div>
      )}

      {/* Bills List */}
      <div>
        <h2 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-3">Contas</h2>
        <div className="border divide-y">
        {loading ? (
          <div className="px-4 py-8 text-center text-sm text-muted-foreground">Carregando...</div>
        ) : bills.length === 0 ? (
          <div className="px-4 py-8 text-center text-sm text-muted-foreground">Nenhuma conta ativa.</div>
        ) : (
          bills.map((bill) => {
            const isPaid = paidIds.has(bill.id);
            const payment = payments.find((p) => p.bill_id === bill.id);
            return (
              <div key={bill.id} className="flex items-center gap-3 px-4 py-3">
                <div
                  className={`flex-shrink-0 h-5 w-5 border flex items-center justify-center ${isPaid ? 'bg-foreground border-foreground' : 'bg-background border-border'}`}
                >
                  {isPaid && <Check className="h-3 w-3 text-background" />}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className={`text-sm font-medium ${isPaid ? 'line-through text-muted-foreground' : ''}`}>
                      {bill.name}
                    </span>
                    <Badge variant="muted">{bill.category}</Badge>
                  </div>
                  <p className="text-xs text-muted-foreground mt-0.5">
                    {bill.due_day ? `Dia ${bill.due_day}` : '—'} · {formatCurrency(bill.value)}
                    {payment?.paid_at && (
                      <span> · Pago em {new Date(payment.paid_at).toLocaleDateString('pt-BR')}</span>
                    )}
                  </p>
                </div>
                <Button
                  size="sm"
                  variant={isPaid ? 'default' : 'outline'}
                  onClick={() => toggle(bill)}
                  className="shrink-0"
                >
                  {isPaid ? (
                    <><X className="h-3 w-3 mr-1" />Desmarcar</>
                  ) : (
                    <><Check className="h-3 w-3 mr-1" />Marcar pago</>
                  )}
                </Button>
              </div>
            );
          })
        )}
        </div>
      </div>
    </div>
  );
}
