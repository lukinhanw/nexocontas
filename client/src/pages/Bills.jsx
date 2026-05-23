import { useState, useEffect, useCallback } from 'react';
import { api } from '@/lib/api';
import { formatCurrency, getCurrentMonthYear, CATEGORIES } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { BillForm } from '@/components/bills/BillForm';
import { toast } from '@/hooks/useToast';
import { Plus, Pencil, Archive, Trash2, RotateCcw } from 'lucide-react';

export default function Bills() {
  const [bills, setBills] = useState([]);
  const [filterCategory, setFilterCategory] = useState('ALL');
  const [filterType, setFilterType] = useState('ALL');
  const [filterActive, setFilterActive] = useState('1');
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const { year, month } = getCurrentMonthYear();
  const [paidIds, setPaidIds] = useState(new Set());
  const [loading, setLoading] = useState(true);

  const fetchBills = useCallback(async () => {
    try {
      const params = new URLSearchParams();
      if (filterCategory !== 'ALL') params.set('category', filterCategory);
      if (filterType !== 'ALL') params.set('type', filterType);
      params.set('active', filterActive);
      const [billsData, paymentsData] = await Promise.all([
        api.get(`/bills?${params.toString()}`),
        api.get(`/payments/month?year=${year}&month=${month}`),
      ]);
      setBills(billsData);
      setPaidIds(new Set(paymentsData.map((p) => p.bill_id)));
    } catch (err) {
      toast({ title: 'Erro', description: err.message, variant: 'destructive' });
    } finally {
      setLoading(false);
    }
  }, [filterCategory, filterType, filterActive, year, month]);

  useEffect(() => { fetchBills(); }, [fetchBills]);

  function openNew() { setEditing(null); setFormOpen(true); }
  function openEdit(bill) { setEditing(bill); setFormOpen(true); }

  async function handleArchive(bill) {
    if (!confirm(`Arquivar "${bill.name}"?`)) return;
    try {
      await api.patch(`/bills/${bill.id}/archive`);
      toast({ title: 'Conta arquivada.' });
      fetchBills();
    } catch (err) {
      toast({ title: 'Erro', description: err.message, variant: 'destructive' });
    }
  }

  async function handleDelete(bill) {
    if (!confirm(`Excluir permanentemente "${bill.name}"? Esta ação não pode ser desfeita.`)) return;
    try {
      await api.delete(`/bills/${bill.id}`);
      toast({ title: 'Conta excluída.' });
      fetchBills();
    } catch (err) {
      toast({ title: 'Erro', description: err.message, variant: 'destructive' });
    }
  }

  async function handleRestore(bill) {
    try {
      await api.put(`/bills/${bill.id}`, { ...bill, active: 1 });
      toast({ title: 'Conta reativada.' });
      fetchBills();
    } catch (err) {
      toast({ title: 'Erro', description: err.message, variant: 'destructive' });
    }
  }

  const totalValue = bills.reduce((s, b) => s + b.value, 0);

  return (
    <div className="space-y-6 max-w-5xl">
      {/* Header */}
      <div className="flex items-center justify-between gap-3 flex-wrap">
        <div>
          <h1 className="text-xl font-bold tracking-tight">Contas</h1>
          <p className="text-sm text-muted-foreground mt-0.5">
            {bills.length} conta(s) · {formatCurrency(totalValue)}/mês
          </p>
        </div>
        <Button onClick={openNew} size="sm">
          <Plus className="h-4 w-4 mr-1.5" />
          Nova Conta
        </Button>
      </div>

      {/* Filters */}
      <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
        <Select value={filterCategory} onValueChange={setFilterCategory}>
          <SelectTrigger className="w-full h-9 text-sm sm:h-8 sm:text-xs">
            <SelectValue placeholder="Categoria" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="ALL">Todas categorias</SelectItem>
            {CATEGORIES.map((c) => <SelectItem key={c} value={c}>{c}</SelectItem>)}
          </SelectContent>
        </Select>

        <Select value={filterType} onValueChange={setFilterType}>
          <SelectTrigger className="w-full h-9 text-sm sm:h-8 sm:text-xs">
            <SelectValue placeholder="Tipo" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="ALL">Todos tipos</SelectItem>
            <SelectItem value="FIXA">FIXA</SelectItem>
            <SelectItem value="UNICA">ÚNICA</SelectItem>
          </SelectContent>
        </Select>

        <Select value={filterActive} onValueChange={setFilterActive}>
          <SelectTrigger className="w-full h-9 text-sm sm:h-8 sm:text-xs">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="1">Ativas</SelectItem>
            <SelectItem value="0">Arquivadas</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {/* Table */}
      <div className="border overflow-hidden md:overflow-x-auto">
        {/* Header row — desktop */}
        <div className="hidden md:grid grid-cols-[1fr_110px_120px_80px_110px_110px_112px] border-b bg-muted/40 text-xs font-medium text-muted-foreground uppercase tracking-wider">
          <div className="px-4 py-2">Conta</div>
          <div className="px-4 py-2">Categoria</div>
          <div className="px-4 py-2">Provedor</div>
          <div className="px-4 py-2">Tipo</div>
          <div className="px-4 py-2">Vencimento</div>
          <div className="px-4 py-2">Valor</div>
          <div className="px-4 py-2">Ações</div>
        </div>

        {loading ? (
          <div className="px-4 py-8 text-center text-sm text-muted-foreground">Carregando...</div>
        ) : bills.length === 0 ? (
          <div className="px-4 py-8 text-center text-sm text-muted-foreground">Nenhuma conta encontrada.</div>
        ) : (
          bills.map((bill) => {
            const isPaid = paidIds.has(bill.id);
            const dueLabel = bill.due_day ? `Dia ${bill.due_day}` : bill.due_date ? bill.due_date : 'Sem vencimento';
            return (
              <div key={bill.id} className="border-b last:border-b-0 group">
                {/* Mobile row */}
                <div className="md:hidden px-4 py-4 space-y-3">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="text-sm font-semibold leading-tight break-words">{bill.name}</p>
                      <div className="flex gap-1.5 mt-2 flex-wrap">
                        <Badge variant="muted" className="text-[11px]">{bill.category}</Badge>
                        <Badge variant="outline" className="text-[11px]">{bill.type}</Badge>
                        <Badge variant="outline" className="text-[11px]">{dueLabel}</Badge>
                        {isPaid && <Badge className="text-[11px]">Pago</Badge>}
                      </div>
                      {(bill.provider || bill.account || bill.ip_address) && (
                        <p className="text-xs text-muted-foreground mt-2 break-words">
                          {[bill.provider, bill.account, bill.ip_address].filter(Boolean).join(' · ')}
                        </p>
                      )}
                    </div>
                    <div className="text-sm font-semibold shrink-0 text-right">{formatCurrency(bill.value)}</div>
                  </div>

                  <div className="grid grid-cols-3 gap-2">
                    <Button size="sm" variant="outline" className="h-8 text-xs w-full" onClick={() => openEdit(bill)}>
                      <Pencil className="h-3 w-3 mr-1" /> Editar
                    </Button>
                    {bill.active ? (
                      <Button size="sm" variant="outline" className="h-8 text-xs w-full" onClick={() => handleArchive(bill)}>
                        <Archive className="h-3 w-3 mr-1" /> Arquivar
                      </Button>
                    ) : (
                      <Button size="sm" variant="outline" className="h-8 text-xs w-full" onClick={() => handleRestore(bill)}>
                        <RotateCcw className="h-3 w-3 mr-1" /> Reativar
                      </Button>
                    )}
                    <Button size="sm" variant="outline" className="h-8 text-xs w-full text-destructive hover:text-destructive" onClick={() => handleDelete(bill)}>
                      <Trash2 className="h-3 w-3 mr-1" /> Excluir
                    </Button>
                  </div>
                </div>

                {/* Desktop row */}
                <div className="hidden md:grid grid-cols-[1fr_110px_120px_80px_110px_110px_112px] items-center">
                  <div className="px-4 py-3">
                    <p className="text-sm font-medium">{bill.name}</p>
                    {bill.ip_address && <p className="text-xs text-muted-foreground font-mono">{bill.ip_address}</p>}
                    {bill.account && <p className="text-xs text-muted-foreground">{bill.account}</p>}
                  </div>
                  <div className="px-4 py-3"><Badge variant="muted">{bill.category}</Badge></div>
                  <div className="px-4 py-3 text-xs text-muted-foreground truncate">{bill.provider || '—'}</div>
                  <div className="px-4 py-3"><Badge variant="outline">{bill.type}</Badge></div>
                  <div className="px-4 py-3 text-sm text-muted-foreground">
                    {dueLabel}
                  </div>
                  <div className="px-4 py-3 text-sm font-medium">{formatCurrency(bill.value)}</div>
                  <div className="px-4 py-3 flex gap-1.5">
                    <Button size="icon" variant="ghost" className="h-7 w-7" onClick={() => openEdit(bill)} title="Editar">
                      <Pencil className="h-3.5 w-3.5" />
                    </Button>
                    {bill.active ? (
                      <Button size="icon" variant="ghost" className="h-7 w-7" onClick={() => handleArchive(bill)} title="Arquivar">
                        <Archive className="h-3.5 w-3.5" />
                      </Button>
                    ) : (
                      <Button size="icon" variant="ghost" className="h-7 w-7" onClick={() => handleRestore(bill)} title="Reativar">
                        <RotateCcw className="h-3.5 w-3.5" />
                      </Button>
                    )}
                    <Button size="icon" variant="ghost" className="h-7 w-7 text-destructive hover:text-destructive" onClick={() => handleDelete(bill)} title="Excluir">
                      <Trash2 className="h-3.5 w-3.5" />
                    </Button>
                  </div>
                </div>
              </div>
            );
          })
        )}
      </div>

      <BillForm
        open={formOpen}
        onClose={() => setFormOpen(false)}
        onSaved={fetchBills}
        initial={editing}
      />
    </div>
  );
}
