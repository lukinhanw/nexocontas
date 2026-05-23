import { useState, useEffect } from 'react';
import { api } from '@/lib/api';
import { formatCurrency, CATEGORIES, BILL_TYPES } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogBody, DialogFooter, DialogClose,
} from '@/components/ui/dialog';
import { toast } from '@/hooks/useToast';

const EMPTY = {
  name: '', category: 'SERVIDOR', provider: '', ip_address: '',
  email: '', account: '', type: 'FIXA', due_day: '', due_date: '',
  value: '', notes: '', active: 1, reminder_enabled: 1,
};

export function BillForm({ open, onClose, onSaved, initial }) {
  const [form, setForm] = useState(EMPTY);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (open) {
      setForm(initial ? {
        ...EMPTY,
        ...initial,
        due_day: initial.due_day ?? '',
        due_date: initial.due_date ?? '',
        value: initial.value ?? '',
        provider: initial.provider ?? '',
        ip_address: initial.ip_address ?? '',
        email: initial.email ?? '',
        account: initial.account ?? '',
        notes: initial.notes ?? '',
      } : EMPTY);
    }
  }, [open, initial]);

  function set(field, val) {
    setForm((f) => ({ ...f, [field]: val }));
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setLoading(true);
    try {
      const payload = {
        ...form,
        due_day: form.due_day !== '' ? Number(form.due_day) : null,
        due_date: form.due_date || null,
        value: Number(form.value),
      };
      if (initial?.id) {
        await api.put(`/bills/${initial.id}`, payload);
        toast({ title: 'Conta atualizada.' });
      } else {
        await api.post('/bills', payload);
        toast({ title: 'Conta criada.' });
      }
      onSaved();
      onClose();
    } catch (err) {
      toast({ title: 'Erro', description: err.message, variant: 'destructive' });
    } finally {
      setLoading(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle>{initial?.id ? 'Editar Conta' : 'Nova Conta'}</DialogTitle>
        </DialogHeader>
        <form onSubmit={handleSubmit}>
          <DialogBody className="space-y-4">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="space-y-1.5 sm:col-span-2">
                <Label>Nome *</Label>
                <Input value={form.name} onChange={(e) => set('name', e.target.value)} required />
              </div>

              <div className="space-y-1.5">
                <Label>Categoria *</Label>
                <Select value={form.category} onValueChange={(v) => set('category', v)}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {CATEGORIES.map((c) => <SelectItem key={c} value={c}>{c}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-1.5">
                <Label>Tipo *</Label>
                <Select value={form.type} onValueChange={(v) => set('type', v)}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {BILL_TYPES.map((t) => <SelectItem key={t} value={t}>{t}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-1.5">
                <Label>Provedor</Label>
                <Input value={form.provider} onChange={(e) => set('provider', e.target.value)} />
              </div>

              <div className="space-y-1.5">
                <Label>Conta / Login</Label>
                <Input value={form.account} onChange={(e) => set('account', e.target.value)} />
              </div>

              <div className="space-y-1.5">
                <Label>IP / Endereço</Label>
                <Input value={form.ip_address} onChange={(e) => set('ip_address', e.target.value)} placeholder="0.0.0.0" />
              </div>

              <div className="space-y-1.5">
                <Label>E-mail do Provedor</Label>
                <Input type="email" value={form.email} onChange={(e) => set('email', e.target.value)} />
              </div>

              {form.type === 'FIXA' ? (
                <div className="space-y-1.5">
                  <Label>Dia Vencimento (1-31)</Label>
                  <Input
                    type="number" min="1" max="31"
                    value={form.due_day}
                    onChange={(e) => set('due_day', e.target.value)}
                    placeholder="Ex: 5"
                  />
                </div>
              ) : (
                <div className="space-y-1.5">
                  <Label>Data Vencimento</Label>
                  <Input
                    type="date"
                    value={form.due_date}
                    onChange={(e) => set('due_date', e.target.value)}
                  />
                </div>
              )}

              <div className="space-y-1.5">
                <Label>Valor (R$) *</Label>
                <Input
                  type="number" min="0" step="0.01"
                  value={form.value}
                  onChange={(e) => set('value', e.target.value)}
                  required
                />
              </div>

              <div className="space-y-1.5 sm:col-span-2">
                <Label>Observações</Label>
                <Textarea value={form.notes} onChange={(e) => set('notes', e.target.value)} rows={2} />
              </div>

              <div className="flex items-center gap-2">
                <input
                  type="checkbox"
                  id="reminder_enabled"
                  checked={!!form.reminder_enabled}
                  onChange={(e) => set('reminder_enabled', e.target.checked ? 1 : 0)}
                  className="h-4 w-4"
                />
                <Label htmlFor="reminder_enabled" className="cursor-pointer">Lembrete por e-mail</Label>
              </div>

              <div className="flex items-center gap-2">
                <input
                  type="checkbox"
                  id="active"
                  checked={!!form.active}
                  onChange={(e) => set('active', e.target.checked ? 1 : 0)}
                  className="h-4 w-4"
                />
                <Label htmlFor="active" className="cursor-pointer">Conta ativa</Label>
              </div>
            </div>
          </DialogBody>
          <DialogFooter>
            <DialogClose asChild>
              <Button type="button" variant="outline">Cancelar</Button>
            </DialogClose>
            <Button type="submit" disabled={loading}>
              {loading ? 'Salvando...' : 'Salvar'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
