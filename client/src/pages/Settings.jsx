import { useState, useEffect } from 'react';
import { api } from '@/lib/api';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { toast } from '@/hooks/useToast';
import { MailCheck } from 'lucide-react';

export default function Settings() {
  const [form, setForm] = useState({
    smtp_host: '', smtp_port: '587', smtp_user: '',
    smtp_password: '', smtp_from: '', recipient_email: '', reminder_days: '5',
  });
  const [pwForm, setPwForm] = useState({ currentPassword: '', newPassword: '', confirm: '' });
  const [loading, setLoading] = useState(false);
  const [testing, setTesting] = useState(false);
  const [savingPw, setSavingPw] = useState(false);
  const [smtpFeedback, setSmtpFeedback] = useState(null);

  useEffect(() => {
    api.get('/settings').then((data) => {
      setForm((f) => ({ ...f, ...data }));
    }).catch((err) => toast({ title: 'Erro', description: err.message, variant: 'destructive' }));
  }, []);

  function setField(k, v) { setForm((f) => ({ ...f, [k]: v })); }

  async function handleSaveSmtp(e) {
    e.preventDefault();
    setLoading(true);
    try {
      await api.put('/settings', form);
      toast({ title: 'Configurações salvas.' });
    } catch (err) {
      toast({ title: 'Erro', description: err.message, variant: 'destructive' });
    } finally {
      setLoading(false);
    }
  }

  async function handleTestEmail() {
    setTesting(true);
    setSmtpFeedback(null);
    try {
      const result = await api.post('/settings/test-email');
      const smtpResponse = result?.details?.response || 'sem resposta do provedor';
      const messageId = result?.details?.messageId || null;
      toast({
        title: 'Perfeito, envio confirmado pelo SMTP',
        description: 'Agora vale conferir sua caixa de entrada e spam nos próximos minutos.',
      });
      setSmtpFeedback({
        recipient: form.recipient_email || 'destinatario configurado',
        response: smtpResponse,
        messageId,
      });
    } catch (err) {
      toast({ title: 'Erro', description: err.message, variant: 'destructive' });
    } finally {
      setTesting(false);
    }
  }

  async function handleChangePassword(e) {
    e.preventDefault();
    if (pwForm.newPassword !== pwForm.confirm) {
      toast({ title: 'Senhas não conferem.', variant: 'destructive' });
      return;
    }
    setSavingPw(true);
    try {
      await api.post('/auth/change-password', {
        currentPassword: pwForm.currentPassword,
        newPassword: pwForm.newPassword,
      });
      toast({ title: 'Senha alterada com sucesso.' });
      setPwForm({ currentPassword: '', newPassword: '', confirm: '' });
    } catch (err) {
      toast({ title: 'Erro', description: err.message, variant: 'destructive' });
    } finally {
      setSavingPw(false);
    }
  }

  return (
    <div className="space-y-6 max-w-5xl">
      <div>
        <h1 className="text-xl font-bold tracking-tight">Configurações</h1>
        <p className="text-sm text-muted-foreground mt-0.5">SMTP, lembretes e segurança</p>
      </div>

      {/* SMTP */}
      <section className="border">
        <div className="px-6 py-4 border-b bg-muted/40">
          <h2 className="text-sm font-semibold uppercase tracking-wider">E-mail / SMTP</h2>
          <p className="text-xs text-muted-foreground mt-0.5">Configuração do servidor de e-mail para envio de lembretes</p>
        </div>
        <form onSubmit={handleSaveSmtp} className="p-6 space-y-4">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label>Servidor SMTP</Label>
              <Input
                placeholder="smtp.gmail.com"
                value={form.smtp_host}
                onChange={(e) => setField('smtp_host', e.target.value)}
              />
            </div>
            <div className="space-y-1.5">
              <Label>Porta</Label>
              <Input
                type="number"
                placeholder="587"
                value={form.smtp_port}
                onChange={(e) => setField('smtp_port', e.target.value)}
              />
            </div>
            <div className="space-y-1.5">
              <Label>Usuário</Label>
              <Input
                type="email"
                placeholder="seu@email.com"
                value={form.smtp_user}
                onChange={(e) => setField('smtp_user', e.target.value)}
              />
            </div>
            <div className="space-y-1.5">
              <Label>Senha</Label>
              <Input
                type="password"
                autoComplete="new-password"
                placeholder="••••••••"
                value={form.smtp_password}
                onChange={(e) => setField('smtp_password', e.target.value)}
              />
            </div>
            <div className="space-y-1.5">
              <Label>Remetente</Label>
              <Input
                placeholder="NexoContas <seu@email.com>"
                value={form.smtp_from}
                onChange={(e) => setField('smtp_from', e.target.value)}
              />
            </div>
            <div className="space-y-1.5">
              <Label>E-mail Destinatário dos Lembretes</Label>
              <Input
                type="email"
                placeholder="para@email.com"
                value={form.recipient_email}
                onChange={(e) => setField('recipient_email', e.target.value)}
              />
            </div>
            <div className="space-y-1.5">
              <Label>Dias de antecedência do lembrete</Label>
              <Input
                type="number" min="1" max="30"
                value={form.reminder_days}
                onChange={(e) => setField('reminder_days', e.target.value)}
              />
            </div>
          </div>
          <div className="flex gap-3 flex-wrap pt-2">
            <Button type="submit" disabled={loading} size="sm">
              {loading ? 'Salvando...' : 'Salvar configurações'}
            </Button>
            <Button type="button" variant="outline" size="sm" disabled={testing} onClick={handleTestEmail}>
              {testing ? 'Enviando...' : 'Testar e-mail'}
            </Button>
          </div>

          {smtpFeedback && (
            <div className="mt-3 border bg-muted/30 p-4">
              <div className="flex items-start gap-3">
                <div className="h-9 w-9 border flex items-center justify-center shrink-0 bg-background">
                  <MailCheck className="h-4 w-4" />
                </div>
                <div className="space-y-1 min-w-0">
                  <p className="text-sm font-semibold">Teste enviado com sucesso</p>
                  <p className="text-sm text-muted-foreground">
                    Acabei de enviar um e-mail de teste para <span className="text-foreground font-medium">{smtpFeedback.recipient}</span>.
                    Se nao aparecer em ate 2 minutos, verifique Spam/Lixo.
                  </p>
                  <div className="flex flex-wrap gap-2 pt-1">
                    <span className="text-xs border px-2 py-1 bg-background">SMTP: {smtpFeedback.response}</span>
                    {smtpFeedback.messageId && (
                      <span className="text-xs border px-2 py-1 bg-background truncate max-w-full">ID: {smtpFeedback.messageId}</span>
                    )}
                  </div>
                </div>
              </div>
            </div>
          )}
        </form>
      </section>

      {/* Change Password */}
      <section className="border">
        <div className="px-6 py-4 border-b bg-muted/40">
          <h2 className="text-sm font-semibold uppercase tracking-wider">Segurança</h2>
          <p className="text-xs text-muted-foreground mt-0.5">Alterar a senha de acesso ao sistema</p>
        </div>
        <form onSubmit={handleChangePassword} className="p-6 space-y-4">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="space-y-1.5 sm:col-span-2">
              <Label>Senha Atual</Label>
              <Input
                type="password"
                autoComplete="current-password"
                value={pwForm.currentPassword}
                onChange={(e) => setPwForm((f) => ({ ...f, currentPassword: e.target.value }))}
                required
              />
            </div>
            <div className="space-y-1.5">
              <Label>Nova Senha</Label>
              <Input
                type="password"
                autoComplete="new-password"
                value={pwForm.newPassword}
                onChange={(e) => setPwForm((f) => ({ ...f, newPassword: e.target.value }))}
                required
                minLength={6}
              />
            </div>
            <div className="space-y-1.5">
              <Label>Confirmar Nova Senha</Label>
              <Input
                type="password"
                autoComplete="new-password"
                value={pwForm.confirm}
                onChange={(e) => setPwForm((f) => ({ ...f, confirm: e.target.value }))}
                required
              />
            </div>
          </div>
          <Button type="submit" size="sm" disabled={savingPw}>
            {savingPw ? 'Alterando...' : 'Alterar senha'}
          </Button>
        </form>
      </section>

      {/* Info */}
      <section className="border">
        <div className="px-6 py-4 border-b bg-muted/40">
          <h2 className="text-sm font-semibold uppercase tracking-wider">Sistema</h2>
        </div>
        <div className="p-6 space-y-2 text-sm text-muted-foreground">
          <p>Lembretes enviados automaticamente todos os dias às <strong className="text-foreground">08:00</strong>.</p>
          <p>Banco de dados SQLite armazenado em <code className="text-xs border px-1 py-0.5">server/data/contas.sqlite</code>.</p>
        </div>
      </section>
    </div>
  );
}
