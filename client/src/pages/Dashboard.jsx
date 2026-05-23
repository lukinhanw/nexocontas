import { useState, useEffect, useCallback } from 'react';
import { api } from '@/lib/api';
import { formatCurrency, getCurrentMonthYear, getMonthName } from '@/lib/utils';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { toast } from '@/hooks/useToast';
import { Check, AlertCircle, TrendingDown, Server, Tv2, Globe } from 'lucide-react';

const CATEGORY_ICONS = {
  SERVIDOR: Server,
  STREAMING: Tv2,
  'DOMÍNIO': Globe,
  OUTRO: AlertCircle,
};

function getDaysUntilDue(dueDay) {
  if (!dueDay) return null;
  const now = new Date();
  const today = now.getDate();
  const year = now.getFullYear();
  const month = now.getMonth();
  let due = new Date(year, month, dueDay);
  if (due < now) due = new Date(year, month + 1, dueDay);
  const diff = Math.round((due - new Date(year, month, today)) / (1000 * 60 * 60 * 24));
  return diff;
}

export default function Dashboard() {
  const { year, month } = getCurrentMonthYear();
  const [summary, setSummary] = useState(null);
  const [bills, setBills] = useState([]);
  const [paidIds, setPaidIds] = useState(new Set());
  const [reminderDays, setReminderDays] = useState(5);
  const [loading, setLoading] = useState(true);

  const fetchAll = useCallback(async () => {
    try {
      const [summaryData, billsData, settingsData, paymentsData] = await Promise.all([
        api.get(`/payments/summary?year=${year}&month=${month}`),
        api.get('/bills?active=1'),
        api.get('/settings'),
        api.get(`/payments/month?year=${year}&month=${month}`),
      ]);
      setSummary(summaryData);
      setBills(billsData);
      setReminderDays(Number(settingsData.reminder_days) || 5);
      setPaidIds(new Set(paymentsData.map((p) => p.bill_id)));
    } catch (err) {
      toast({ title: 'Erro', description: err.message, variant: 'destructive' });
    } finally {
      setLoading(false);
    }
  }, [year, month]);

  useEffect(() => { fetchAll(); }, [fetchAll]);

  async function togglePaid(bill) {
    try {
      if (paidIds.has(bill.id)) {
        await api.post('/payments/unmark', { bill_id: bill.id, year, month });
        setPaidIds((prev) => { const s = new Set(prev); s.delete(bill.id); return s; });
        toast({ title: 'Desmarcado', description: `${bill.name} marcado como pendente.` });
      } else {
        await api.post('/payments/mark', { bill_id: bill.id, year, month });
        setPaidIds((prev) => new Set([...prev, bill.id]));
        toast({ title: 'Pago!', description: `${bill.name} marcado como pago.` });
      }
      const summaryData = await api.get(`/payments/summary?year=${year}&month=${month}`);
      setSummary(summaryData);
    } catch (err) {
      toast({ title: 'Erro', description: err.message, variant: 'destructive' });
    }
  }

  const upcomingBills = bills.filter((b) => {
    if (paidIds.has(b.id)) return false;
    if (b.type === 'FIXA' && b.due_day) {
      const days = getDaysUntilDue(b.due_day);
      return days !== null && days <= reminderDays;
    }
    if (b.type === 'UNICA' && b.due_date) {
      const diff = Math.round((new Date(b.due_date) - new Date()) / (1000 * 60 * 60 * 24));
      return diff <= reminderDays;
    }
    return false;
  });

  if (loading) {
    return (
      <div className="flex items-center justify-center h-48 text-muted-foreground text-sm">
        Carregando...
      </div>
    );
  }

  const monthLabel = `${getMonthName(month)} ${year}`;

  return (
    <div className="space-y-6 max-w-5xl">
      {/* Header */}
      <div>
        <h1 className="text-xl font-bold tracking-tight">Dashboard</h1>
        <p className="text-sm text-muted-foreground mt-0.5">{monthLabel}</p>
      </div>

      {/* Summary Cards */}
      {summary && (
        <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
          <Card>
            <CardHeader className="pb-2 pt-4 px-4">
              <CardTitle className="text-xs font-medium text-muted-foreground uppercase tracking-wider">Total Mensal</CardTitle>
            </CardHeader>
            <CardContent className="px-4 pb-4">
              <div className="text-xl font-bold">{formatCurrency(summary.total)}</div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-2 pt-4 px-4">
              <CardTitle className="text-xs font-medium text-muted-foreground uppercase tracking-wider">Pago</CardTitle>
            </CardHeader>
            <CardContent className="px-4 pb-4">
              <div className="text-xl font-bold text-foreground">{formatCurrency(summary.paid)}</div>
              <p className="text-xs text-muted-foreground mt-0.5">{summary.paidCount} de {summary.totalCount} contas</p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-2 pt-4 px-4">
              <CardTitle className="text-xs font-medium text-muted-foreground uppercase tracking-wider">Pendente</CardTitle>
            </CardHeader>
            <CardContent className="px-4 pb-4">
              <div className="text-xl font-bold">{formatCurrency(summary.pending)}</div>
              <p className="text-xs text-muted-foreground mt-0.5">{summary.totalCount - summary.paidCount} contas</p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-2 pt-4 px-4">
              <CardTitle className="text-xs font-medium text-muted-foreground uppercase tracking-wider">Pago %</CardTitle>
            </CardHeader>
            <CardContent className="px-4 pb-4">
              <div className="text-xl font-bold">
                {summary.total > 0 ? Math.round((summary.paid / summary.total) * 100) : 0}%
              </div>
              <div className="mt-1.5 h-1.5 bg-muted w-full">
                <div
                  className="h-1.5 bg-foreground transition-all"
                  style={{ width: `${summary.total > 0 ? (summary.paid / summary.total) * 100 : 0}%` }}
                />
              </div>
            </CardContent>
          </Card>
        </div>
      )}

      {/* By Category */}
      {summary?.byCategory && (
        <div>
          <h2 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-3">Por categoria</h2>
          <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
            {Object.entries(summary.byCategory).map(([cat, val]) => {
              const Icon = CATEGORY_ICONS[cat] || TrendingDown;
              return (
                <Card key={cat} className="flex flex-row items-center gap-3 p-4">
                  <Icon className="h-4 w-4 shrink-0 text-muted-foreground" />
                  <div>
                    <p className="text-xs text-muted-foreground">{cat}</p>
                    <p className="text-sm font-semibold">{formatCurrency(val)}</p>
                  </div>
                </Card>
              );
            })}
          </div>
        </div>
      )}

      {/* Upcoming Bills */}
      <div>
        <h2 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-3">
          Vencendo em até {reminderDays} dias
        </h2>
        {upcomingBills.length === 0 ? (
          <div className="border p-6 text-sm text-muted-foreground text-center">
            Nenhuma conta vencendo nos próximos {reminderDays} dias.
          </div>
        ) : (
          <div className="border divide-y">
            {upcomingBills.map((bill) => {
              const days = getDaysUntilDue(bill.due_day);
              const isPaid = paidIds.has(bill.id);
              return (
                <div key={bill.id} className="flex items-center gap-3 px-4 py-3">
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="text-sm font-medium">{bill.name}</span>
                      <Badge variant="muted">{bill.category}</Badge>
                      {days !== null && days <= 0 && (
                        <Badge className="border-destructive/40 bg-destructive/10 text-destructive">
                          Vence hoje!
                        </Badge>
                      )}
                      {days !== null && days > 0 && (
                        <Badge variant="muted">
                          {days}d
                        </Badge>
                      )}
                    </div>
                    <p className="text-xs text-muted-foreground mt-0.5">
                      Vence dia {bill.due_day} — {formatCurrency(bill.value)}
                    </p>
                  </div>
                  <Button
                    size="sm"
                    variant={isPaid ? 'default' : 'outline'}
                    onClick={() => togglePaid(bill)}
                    className="shrink-0"
                  >
                    <Check className="h-3.5 w-3.5 mr-1" />
                    {isPaid ? 'Pago' : 'Marcar pago'}
                  </Button>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* All Bills Table */}
      <div>
        <h2 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-3">
          Todas as contas — {monthLabel}
        </h2>
        <div className="border">
          <div className="hidden md:grid grid-cols-[1fr_120px_80px_100px_120px] gap-0 border-b bg-muted/40 text-xs font-medium text-muted-foreground uppercase tracking-wider">
            <div className="px-4 py-2">Conta</div>
            <div className="px-4 py-2">Categoria</div>
            <div className="px-4 py-2">Dia</div>
            <div className="px-4 py-2">Valor</div>
            <div className="px-4 py-2">Status</div>
          </div>
          {bills.map((bill) => {
            const isPaid = paidIds.has(bill.id);
            return (
              <div
                key={bill.id}
                className="grid grid-cols-1 md:grid-cols-[1fr_120px_80px_100px_120px] border-b last:border-b-0 group"
              >
                <div className="px-4 py-3 text-sm font-medium">{bill.name}</div>
                <div className="px-4 py-3 hidden md:block">
                  <Badge variant="muted">{bill.category}</Badge>
                </div>
                <div className="px-4 py-3 text-sm text-muted-foreground hidden md:block">
                  {bill.due_day ? `Dia ${bill.due_day}` : '—'}
                </div>
                <div className="px-4 py-3 text-sm font-medium hidden md:block">{formatCurrency(bill.value)}</div>
                <div className="px-4 py-3 flex items-center">
                  <Button
                    size="sm"
                    variant={isPaid ? 'default' : 'outline'}
                    onClick={() => togglePaid(bill)}
                    className="text-xs h-7"
                  >
                    <Check className="h-3 w-3 mr-1" />
                    {isPaid ? 'Pago' : 'Pendente'}
                  </Button>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
