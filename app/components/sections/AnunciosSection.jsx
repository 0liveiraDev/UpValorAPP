'use client';

import React, { useEffect, useMemo, useState, useCallback } from 'react';
import {
  Megaphone,
  Link2,
  Unlink,
  RefreshCw,
  AlertTriangle,
  ChevronRight,
  X,
  BarChart3,
  MousePointerClick,
  Eye,
  CheckCircle2,
  MessageCircle,
  ShoppingCart,
  PlayCircle,
  Users,
  Key,
  ShieldAlert,
} from 'lucide-react';
import { motion, AnimatePresence, useDragControls } from 'framer-motion';
import { formatMoney } from '@/lib/dashboard/format.js';

const PRESETS = [
  { value: 'today', label: 'Hoje' },
  { value: 'last_7d', label: '7 dias' },
  { value: 'last_30d', label: '30 dias' },
  { value: 'this_month', label: 'Este mês' },
  { value: 'last_month', label: 'Mês passado' },
];

const fmtInt = (n) => Number(n || 0).toLocaleString('pt-BR');
const fmtPct = (n) => `${Number(n || 0).toLocaleString('pt-BR', { maximumFractionDigits: 2 })}%`;

function KpiCard({ label, value, subLabel, tone = 'text-fg', icon: Icon }) {
  return (
    <div className="rounded-2xl border border-line bg-surface-2/60 p-3 sm:p-4 min-w-0 flex flex-col justify-between">
      <div className="flex items-center justify-between gap-1">
        <p className="text-[11px] sm:text-xs text-muted truncate">{label}</p>
        {Icon && <Icon className="w-3.5 h-3.5 text-muted shrink-0 opacity-70" />}
      </div>
      <p className={`uv-num text-lg sm:text-xl font-bold mt-1.5 truncate ${tone}`}>
        {value}
      </p>
      {subLabel && (
        <p className="text-[10px] sm:text-[11px] text-muted truncate mt-1">
          {subLabel}
        </p>
      )}
    </div>
  );
}

function CampaignResultBadge({ campaign }) {
  const { messages = 0, checkouts = 0, leads = 0, purchases = 0, videoPlays = 0, clicks = 0 } = campaign;
  const items = [];
  if (messages > 0) {
    items.push(
      <span key="msg" className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-semibold bg-pos/15 text-pos border border-pos/25">
        <MessageCircle className="w-3 h-3" />
        {fmtInt(messages)} msgs
      </span>
    );
  }
  if (checkouts > 0) {
    items.push(
      <span key="chk" className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-semibold bg-accent/15 text-accent-fg border border-accent/25">
        <ShoppingCart className="w-3 h-3" />
        {fmtInt(checkouts)} checkouts
      </span>
    );
  }
  if (leads > 0) {
    items.push(
      <span key="lead" className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-semibold bg-traffic/15 text-traffic border border-traffic/25">
        <Users className="w-3 h-3" />
        {fmtInt(leads)} leads
      </span>
    );
  }
  if (purchases > 0) {
    items.push(
      <span key="pur" className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-semibold bg-pos/20 text-pos border border-pos/30">
        <CheckCircle2 className="w-3 h-3" />
        {fmtInt(purchases)} compras
      </span>
    );
  }
  if (videoPlays > 0 && items.length === 0) {
    items.push(
      <span key="vid" className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-semibold bg-warn/15 text-warn border border-warn/25">
        <PlayCircle className="w-3 h-3" />
        {fmtInt(videoPlays)} plays
      </span>
    );
  }
  if (items.length === 0) {
    items.push(
      <span key="clk" className="text-muted text-xs uv-num">
        {fmtInt(clicks)} cliques
      </span>
    );
  }
  return <div className="flex flex-wrap items-center justify-end gap-1.5">{items}</div>;
}

function AccountLinker({ client, accounts, onSave }) {
  const [value, setValue] = useState(client.meta_ad_account_id || '');
  const [saving, setSaving] = useState(false);

  const save = async (v) => {
    setSaving(true);
    try {
      await onSave(client, v);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="flex flex-col sm:flex-row gap-2 mt-3 pt-3 border-t border-line/60" onClick={(e) => e.stopPropagation()}>
      {accounts.length > 0 ? (
        <select
          value={value}
          onChange={(e) => setValue(e.target.value)}
          className="flex-1 min-w-0 h-9 rounded-xl uv-glass-input px-2.5 text-xs sm:text-sm text-fg focus:outline-none focus:ring-1 focus:ring-accent"
        >
          <option value="">Selecionar conta da Meta…</option>
          {accounts.map((a) => (
            <option key={a.id} value={a.id}>
              {a.name} ({a.status})
            </option>
          ))}
        </select>
      ) : (
        <input
          value={value}
          onChange={(e) => setValue(e.target.value)}
          placeholder="act_123456789"
          className="flex-1 min-w-0 h-9 rounded-xl uv-glass-input px-3 text-xs sm:text-sm text-fg focus:outline-none focus:ring-1 focus:ring-accent"
        />
      )}
      <button
        disabled={saving || !value}
        onClick={() => save(value)}
        className="h-9 px-3.5 rounded-xl bg-accent text-white text-xs sm:text-sm font-medium disabled:opacity-40 cursor-pointer inline-flex items-center justify-center gap-1.5 shrink-0 transition-opacity hover:opacity-90"
      >
        <Link2 className="w-4 h-4" /> Vincular
      </button>
    </div>
  );
}

// Componente com os detalhes, KPIs e Campanhas do cliente (compartilhado entre desktop e popup mobile)
function ClientMetricsView({
  client,
  preset,
  setPreset,
  insights,
  loading,
  onRefresh,
  onUnlink,
  onClose,
  isModal = false,
}) {
  const t = insights?.totals;

  return (
    <div className="space-y-4">
      {/* Cabeçalho do Cliente Selecionado */}
      <div className="flex items-start justify-between gap-3 pb-3 border-b border-line/70">
        <div className="min-w-0 flex-1">
          <h2 className="text-lg sm:text-xl font-bold text-fg truncate">{client.name}</h2>
          <div className="flex flex-wrap items-center gap-2 mt-1">
            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-medium bg-traffic/15 text-traffic border border-traffic/25">
              <Megaphone className="w-3 h-3" />
              <span className="uv-num">{client.meta_ad_account_id}</span>
            </span>
            <button
              onClick={() => onUnlink(client)}
              className="text-xs text-muted hover:text-neg inline-flex items-center gap-1 cursor-pointer transition-colors"
            >
              <Unlink className="w-3.5 h-3.5" /> Desvincular
            </button>
          </div>
        </div>

        {/* Ações no Canto Superior Direito: Atualizar + Fechar (X) */}
        <div className="flex items-center gap-2 shrink-0">
          <button
            onClick={onRefresh}
            disabled={loading}
            className="h-8 px-3 rounded-full uv-glass-btn text-xs font-medium text-fg inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50 transition-colors"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin text-accent' : ''}`} />
            <span>Atualizar</span>
          </button>
          {isModal && onClose && (
            <button
              onClick={onClose}
              className="hidden sm:flex p-1.5 rounded-full border border-line/70 bg-surface-2/70 hover:bg-surface-2 text-muted hover:text-fg transition-colors cursor-pointer"
              aria-label="Fechar pop-up"
              title="Fechar"
            >
              <X className="w-5 h-5" />
            </button>
          )}
        </div>
      </div>

      {/* Seletor de Períodos Centralizado e Equilibrado */}
      <div className="w-full flex items-center justify-center">
        <div className="flex items-center justify-between w-full rounded-full border border-line bg-surface-2/80 p-1 gap-1 overflow-x-auto custom-scrollbar">
          {PRESETS.map((p) => (
            <button
              key={p.value}
              onClick={() => setPreset(p.value)}
              className={`flex-1 text-center px-2 sm:px-3 py-1.5 rounded-full text-[11px] sm:text-xs md:text-sm whitespace-nowrap cursor-pointer transition-colors font-medium ${
                preset === p.value ? 'bg-accent text-white shadow-sm font-semibold' : 'text-muted hover:text-fg'
              }`}
            >
              {p.label}
            </button>
          ))}
        </div>
      </div>

      {/* Grid Inteligente de Indicadores Reais */}
      <div className={`grid grid-cols-2 sm:grid-cols-4 gap-2.5 sm:gap-3 transition-opacity ${loading ? 'opacity-50' : ''}`}>
        <KpiCard label="Investimento" value={formatMoney(t?.spend || 0)} subLabel="Total no período" tone="text-traffic" icon={BarChart3} />
        
        {/* Mensagens Geradas */}
        <KpiCard
          label="Mensagens Iniciadas"
          value={fmtInt(t?.messages || 0)}
          subLabel={t?.messages > 0 ? `Custo: ${formatMoney(t?.costPerMessage)}/msg` : 'WhatsApp / Direct'}
          tone={t?.messages > 0 ? 'text-pos' : 'text-fg'}
          icon={MessageCircle}
        />

        {/* Finalizações de Compra (Pixel) */}
        <KpiCard
          label="Finalizações de Compra"
          value={fmtInt(t?.checkouts || 0)}
          subLabel={t?.checkouts > 0 ? `Custo: ${formatMoney(t?.costPerCheckout)}/chk` : 'Checkout Pixel'}
          tone={t?.checkouts > 0 ? 'text-accent-fg' : 'text-fg'}
          icon={ShoppingCart}
        />

        {/* Cadastros / Leads */}
        <KpiCard
          label="Cadastros / Leads"
          value={fmtInt(t?.leads || 0)}
          subLabel={t?.leads > 0 ? `Custo: ${formatMoney(t?.costPerLead)}/lead` : 'Formulários / Pixel'}
          tone={t?.leads > 0 ? 'text-traffic' : 'text-fg'}
          icon={Users}
        />

        {/* Plays de Vídeo */}
        <KpiCard
          label="Plays de Vídeo"
          value={fmtInt(t?.videoPlays || 0)}
          subLabel="Reproduções"
          tone="text-fg"
          icon={PlayCircle}
        />

        {/* Alcance de Pessoas */}
        <KpiCard
          label="Alcance"
          value={fmtInt(t?.reach || 0)}
          subLabel="Pessoas únicas"
          tone="text-fg"
          icon={Eye}
        />

        {/* Cliques no Link */}
        <KpiCard
          label="Cliques no Link"
          value={fmtInt(t?.clicks || 0)}
          subLabel={`CTR: ${fmtPct(t?.ctr)}`}
          tone="text-fg"
          icon={MousePointerClick}
        />

        {/* CPC Médio */}
        <KpiCard
          label="CPC Médio"
          value={formatMoney(t?.cpc || 0)}
          subLabel="Custo por clique"
          tone="text-fg"
        />
      </div>

      {/* Card de Campanhas com Rolagem Interna (.custom-scrollbar) */}
      <div className="uv-card uv-glass-inset overflow-hidden">
        <div className="px-4 py-3 border-b border-line/60 flex items-center justify-between">
          <p className="font-semibold text-sm sm:text-base text-fg">Campanhas no Período</p>
          <span className="text-xs text-muted uv-num">
            {insights?.campaigns?.length || 0} campanha{insights?.campaigns?.length === 1 ? '' : 's'}
          </span>
        </div>
        <div className="max-h-[300px] sm:max-h-[360px] overflow-auto custom-scrollbar">
          <table className="w-full text-xs sm:text-sm">
            <thead className="text-muted text-[11px] sm:text-xs sticky top-0 bg-surface border-b border-line">
              <tr>
                <th className="text-left px-3 sm:px-4 py-2 font-medium">Nome da Campanha</th>
                <th className="text-right px-2.5 sm:px-3 py-2 font-medium">Investido</th>
                <th className="text-right px-2.5 sm:px-3 py-2 font-medium">Cliques</th>
                <th className="text-right px-3 sm:px-4 py-2 font-medium">Resultados</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {(insights?.campaigns || []).map((c) => (
                <tr key={c.id} className="hover:bg-surface-2/40 transition-colors">
                  <td className="px-3 sm:px-4 py-2.5 text-fg font-medium max-w-[150px] sm:max-w-[240px] truncate" title={c.name}>
                    {c.name}
                  </td>
                  <td className="px-2.5 sm:px-3 py-2.5 text-right uv-num font-medium text-traffic">
                    {formatMoney(c.spend)}
                  </td>
                  <td className="px-2.5 sm:px-3 py-2.5 text-right uv-num text-muted">
                    {fmtInt(c.clicks)}
                  </td>
                  <td className="px-3 sm:px-4 py-2.5 text-right">
                    <CampaignResultBadge campaign={c} />
                  </td>
                </tr>
              ))}
              {!loading && insights && insights.campaigns.length === 0 && (
                <tr>
                  <td colSpan={4} className="px-4 py-8 text-center text-muted text-xs sm:text-sm">
                    Nenhuma veiculação de anúncio registrada neste período.
                  </td>
                </tr>
              )}
              {loading && !insights && (
                <tr>
                  <td colSpan={4} className="px-4 py-8 text-center text-muted text-xs sm:text-sm">
                    <RefreshCw className="w-5 h-5 animate-spin text-accent mx-auto mb-2" />
                    Carregando dados da Meta Ads…
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

export default function AnunciosSection({ clients = [], onLinkAccount, userId }) {
  const [configured, setConfigured] = useState(null);
  const [accounts, setAccounts] = useState([]);
  const [preset, setPreset] = useState('last_30d');
  const [selectedId, setSelectedId] = useState(null);
  const [insights, setInsights] = useState(null);
  const [loading, setLoading] = useState(false);
  const [refreshingAccounts, setRefreshingAccounts] = useState(false);
  const [error, setError] = useState('');
  const [isMobileModalOpen, setIsMobileModalOpen] = useState(false);

  // Modal de gerenciamento do token Meta
  const [isTokenModalOpen, setIsTokenModalOpen] = useState(false);
  const [tokenInput, setTokenInput] = useState('');
  const [savingToken, setSavingToken] = useState(false);
  const [tokenFeedback, setTokenFeedback] = useState({ type: '', text: '' });

  // Hook de controle tátil de arraste para fechar o pop-up no mobile
  const dragControls = useDragControls();

  const list = useMemo(() => clients.filter((c) => c.contract_status !== 'Cancelado'), [clients]);
  const selected = list.find((c) => c.id === selectedId) || null;
  const accountName = (id) => accounts.find((a) => a.id === id)?.name || id;

  const loadAccounts = useCallback(async (force = false) => {
    const userParam = userId ? `&userId=${encodeURIComponent(userId)}` : '';
    const refreshParam = force ? '&refresh=1' : '';
    if (force) setRefreshingAccounts(true);
    try {
      const s = await fetch(`/api/meta?action=status${userParam}`).then((r) => r.json());
      setConfigured(s.configured);
      if (s.configured) {
        const d = await fetch(`/api/meta?action=accounts${userParam}${refreshParam}`).then((r) => r.json());
        if (Array.isArray(d)) {
          setAccounts(d);
          setError('');
        } else {
          setError(d.error || 'Falha ao listar contas');
        }
      }
    } catch {
      setConfigured(false);
      if (force) setError('Falha ao listar contas');
    } finally {
      if (force) setRefreshingAccounts(false);
    }
  }, [userId]);

  useEffect(() => {
    loadAccounts(false);
  }, [loadAccounts]);

  const selectedAccountId = selected?.meta_ad_account_id;

  const loadInsights = useCallback(async (force = false) => {
    if (!selectedAccountId || !configured) {
      setInsights(null);
      return;
    }
    setLoading(true);
    setError('');
    try {
      const userParam = userId ? `&userId=${encodeURIComponent(userId)}` : '';
      const refreshParam = force ? '&refresh=1' : '';
      const r = await fetch(
        `/api/meta?action=insights&accountId=${encodeURIComponent(selectedAccountId)}&preset=${preset}${userParam}${refreshParam}`
      );
      const d = await r.json();
      if (!r.ok) throw new Error(d.error || 'Erro ao buscar métricas');
      setInsights(d);
    } catch (e) {
      setError(e.message);
      setInsights(null);
    } finally {
      setLoading(false);
    }
  }, [selectedAccountId, preset, configured, userId]);

  useEffect(() => {
    // Sincroniza as métricas remotas e limpa a seleção sem conta vinculada.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    loadInsights();
  }, [loadInsights]);

  const handleSelectClient = (c) => {
    setSelectedId(c.id);
    if (c.meta_ad_account_id) {
      setIsMobileModalOpen(true);
    }
  };

  const handleUnlink = async (c) => {
    if (confirm(`Deseja desvincular a conta de anúncios de ${c.name}?`)) {
      await onLinkAccount(c, null);
      setIsMobileModalOpen(false);
    }
  };

  const handleSaveToken = async (e) => {
    e?.preventDefault();
    if (!tokenInput.trim() || !userId) return;
    setSavingToken(true);
    setTokenFeedback({ type: '', text: '' });
    try {
      const res = await fetch('/api/meta', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ userId, token: tokenInput.trim() }),
      });
      const d = await res.json();
      if (!res.ok) throw new Error(d.error || 'Erro ao salvar token');
      setTokenFeedback({ type: 'success', text: 'Token da Meta salvo com sucesso! Atualizando contas…' });
      setTokenInput('');
      setTimeout(() => {
        setIsTokenModalOpen(false);
        setTokenFeedback({ type: '', text: '' });
        loadAccounts();
      }, 1200);
    } catch (err) {
      setTokenFeedback({ type: 'error', text: err.message || 'Erro ao salvar token' });
    } finally {
      setSavingToken(false);
    }
  };

  return (
    <div className="space-y-5">
      {/* Cabeçalho da Seção */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl md:text-[28px] font-semibold text-fg tracking-tight">Anúncios</h1>
          <p className="text-xs sm:text-sm text-muted mt-0.5">
            Métricas de tráfego pago da Meta Ads por cliente
          </p>
        </div>
        <div className="flex items-center gap-2">
          {configured && (
            <button
              onClick={() => loadAccounts(true)}
              disabled={refreshingAccounts}
              className="h-8 px-3 rounded-full uv-glass-btn text-xs font-medium text-fg inline-flex items-center gap-1.5 cursor-pointer transition-colors disabled:opacity-50"
              title="Buscar novas contas de anúncios na Meta"
            >
              <RefreshCw className={`w-3.5 h-3.5 text-accent ${refreshingAccounts ? 'animate-spin' : ''}`} />
              <span>Atualizar Contas</span>
            </button>
          )}
          <button
            onClick={() => setIsTokenModalOpen(true)}
            className="h-8 px-3 rounded-full uv-glass-btn text-xs font-medium text-fg inline-flex items-center gap-1.5 cursor-pointer transition-colors"
            title="Configurar ou trocar Token da Meta"
          >
            <Key className="w-3.5 h-3.5 text-accent" />
            <span>Configurar Token</span>
          </button>
        </div>
      </div>

      {configured === false && (
        <div className="rounded-2xl border border-warn/30 bg-warn/10 p-4 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 text-sm">
          <div className="flex items-start gap-3">
            <AlertTriangle className="w-5 h-5 text-warn shrink-0 mt-0.5" />
            <div className="text-fg">
              <p className="font-medium">Conexão com a Meta não configurada</p>
              <p className="text-muted mt-1 text-xs sm:text-sm">
                Nenhuma conta da Meta conectada para este usuário.
              </p>
            </div>
          </div>
          <button
            onClick={() => setIsTokenModalOpen(true)}
            className="px-3.5 py-1.5 rounded-xl bg-accent text-white text-xs font-medium cursor-pointer shrink-0 transition-opacity hover:opacity-90"
          >
            Conectar Token
          </button>
        </div>
      )}

      {error && (
        <div className="rounded-2xl border border-neg/30 bg-neg/10 p-4 text-xs sm:text-sm text-neg break-words flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
          <div className="flex items-start gap-2.5">
            <ShieldAlert className="w-5 h-5 shrink-0 text-neg mt-0.5" />
            <div>
              <p className="font-semibold">
                {error.includes('API access blocked') ? 'Acesso à API bloqueado pela Meta' : 'Atenção na conexão com a Meta'}
              </p>
              <p className="text-neg/90 text-xs mt-1 max-w-2xl leading-relaxed">
                {error.includes('API access blocked')
                  ? 'A Meta bloqueou as chamadas deste token por verificação de segurança upstream (exige checagem em "Ações necessárias" no developers.facebook.com ou um novo token gerado no Gerenciador de Negócios / Graph API Explorer).'
                  : error}
              </p>
            </div>
          </div>
          <button
            onClick={() => setIsTokenModalOpen(true)}
            className="px-3 py-1.5 rounded-xl bg-neg/20 hover:bg-neg/30 text-fg text-xs font-semibold shrink-0 transition-colors cursor-pointer border border-neg/30"
          >
            Trocar / Inserir Novo Token
          </button>
        </div>
      )}

      {/* Grid Principal: Lista à Esquerda (Desktop/Mobile) e Detalhes à Direita (Desktop) */}
      <div className="grid grid-cols-1 lg:grid-cols-[360px_1fr] gap-4 items-start">
        {/* Card 1: Lista de Clientes com Rolagem Suave */}
        <div className="uv-card p-3 sm:p-4 flex flex-col">
          <div className="flex items-center justify-between pb-3 px-1 border-b border-line">
            <span className="font-semibold text-sm sm:text-base text-fg">Clientes</span>
            <span className="text-xs text-muted uv-num">
              {list.filter((c) => c.meta_ad_account_id).length} de {list.length} com Meta
            </span>
          </div>

          <div className="mt-3 space-y-2 max-h-[580px] overflow-y-auto custom-scrollbar pr-1">
            {list.length === 0 && (
              <p className="text-xs sm:text-sm text-muted p-4 text-center">Nenhum cliente ativo.</p>
            )}

            {list.map((c) => {
              const active = c.id === selectedId;
              const hasAccount = Boolean(c.meta_ad_account_id);

              return (
                <div
                  key={c.id}
                  onClick={() => handleSelectClient(c)}
                  className={`rounded-xl p-3 cursor-pointer transition-all border ${
                    active
                      ? 'border-accent/40 bg-accent/10 shadow-sm'
                      : 'border-line/70 hover:border-line hover:bg-surface-2/60'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-1.5">
                        <p className="font-semibold text-xs sm:text-sm text-fg truncate">{c.name}</p>
                        {hasAccount && (
                          <CheckCircle2 className="w-3.5 h-3.5 text-pos shrink-0" title="Conta Vinculada" />
                        )}
                      </div>

                      {hasAccount ? (
                        <p className="text-[11px] sm:text-xs text-traffic font-medium mt-0.5 truncate">
                          {accountName(c.meta_ad_account_id)}
                        </p>
                      ) : (
                        <p className="text-[11px] sm:text-xs text-muted mt-0.5">Sem conta vinculada</p>
                      )}
                    </div>

                    <div className="flex items-center gap-1 shrink-0">
                      {hasAccount && (
                        <span className="lg:hidden text-[11px] font-medium text-accent bg-accent/15 px-2 py-0.5 rounded-full">
                          Ver dados
                        </span>
                      )}
                      <ChevronRight
                        className={`w-4 h-4 transition-transform ${
                          active ? 'text-accent-fg translate-x-0.5' : 'text-muted'
                        }`}
                      />
                    </div>
                  </div>

                  {/* Seletor inline de vínculo se o cliente estiver aberto e sem conta vinculada */}
                  {active && !hasAccount && (
                    <AccountLinker client={c} accounts={accounts} onSave={onLinkAccount} />
                  )}
                </div>
              );
            })}
          </div>
        </div>

        {/* Card 2: Painel Fixo à Direita (Apenas Telas Grandes - Desktop) */}
        <div className="hidden lg:block min-w-0 uv-card p-5">
          <AnimatePresence mode="wait">
            {!selected ? (
              <div className="py-24 text-center text-muted">
                <Megaphone className="w-10 h-10 mx-auto mb-3 opacity-40 text-accent" />
                <p className="font-medium text-fg">Nenhum cliente selecionado</p>
                <p className="text-xs text-muted mt-1">
                  Selecione um cliente na lista ao lado para acompanhar as métricas da Meta Ads.
                </p>
              </div>
            ) : !selected.meta_ad_account_id ? (
              <div className="py-24 text-center text-muted">
                <Megaphone className="w-10 h-10 mx-auto mb-3 opacity-40 text-warn" />
                <p className="font-medium text-fg">Vincule uma conta de anúncios</p>
                <p className="text-xs text-muted mt-1 max-w-sm mx-auto">
                  Vincule a conta correspondente a <b className="text-fg">{selected.name}</b> no card ao lado para carregar os dados.
                </p>
              </div>
            ) : (
              <motion.div
                key={`${selected.id}-${preset}`}
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.18 }}
              >
                <ClientMetricsView
                  client={selected}
                  preset={preset}
                  setPreset={setPreset}
                  insights={insights}
                  loading={loading}
                  onRefresh={() => loadInsights(true)}
                  onUnlink={handleUnlink}
                />
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>

      {/* POP-UP / BOTTOM-SHEET MODAL PARA MOBILE COM ANIMAÇÃO SUBINDO E CONTROLE TÁTIL (SWIPE DOWN) */}
      <AnimatePresence>
        {isMobileModalOpen && selected && selected.meta_ad_account_id && (
          <div className="lg:hidden fixed inset-0 z-[120] flex items-end sm:items-center justify-center p-0 sm:p-4">
            {/* Backdrop com blur suave */}
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.2 }}
              className="absolute inset-0 uv-scrim"
              onClick={() => setIsMobileModalOpen(false)}
            />

            {/* Container do Pop-up Bottom-Sheet com física de mola e gesto tátil de arraste */}
            <motion.div
              drag="y"
              dragControls={dragControls}
              dragListener={false}
              dragConstraints={{ top: 0, bottom: 0 }}
              dragElastic={{ top: 0.05, bottom: 0.65 }}
              onDragEnd={(e, info) => {
                // Ao puxar a barrinha mais de 80px para baixo ou soltar com velocidade: fecha o pop-up
                if (info.offset.y > 80 || info.velocity.y > 300) {
                  setIsMobileModalOpen(false);
                }
              }}
              initial={{ y: '100%', opacity: 0.6 }}
              animate={{ y: 0, opacity: 1 }}
              exit={{ y: '100%', opacity: 0 }}
              transition={{ type: 'spring', damping: 28, stiffness: 320, mass: 0.8 }}
              className="relative uv-glass-overlay rounded-t-[28px] sm:rounded-2xl w-full max-w-xl max-h-[92vh] flex flex-col overflow-hidden z-10"
            >
              {/* Barra tátil superior com alça de arraste centralizada e botão de fechar rápido */}
              <div
                onPointerDown={(e) => dragControls.start(e)}
                className="w-full pt-3 pb-2.5 px-4 flex items-center justify-between cursor-grab active:cursor-grabbing sm:hidden shrink-0 select-none touch-none border-b border-line/40 bg-transparent"
                aria-label="Puxar para fechar"
              >
                <div className="w-8" />
                <div className="flex flex-col items-center">
                  <div className="w-12 h-1.5 bg-line-strong rounded-full transition-colors active:bg-accent" />
                  <span className="text-[10px] text-muted/60 mt-1 font-medium tracking-wide">deslize para fechar</span>
                </div>
                <button
                  type="button"
                  onClick={() => setIsMobileModalOpen(false)}
                  onPointerDown={(e) => e.stopPropagation()}
                  className="w-8 h-8 rounded-full border border-line bg-surface-2/80 hover:bg-surface-2 text-muted hover:text-fg flex items-center justify-center cursor-pointer transition-colors"
                  aria-label="Fechar pop-up"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="p-4 sm:p-5 pt-1 sm:pt-4 overflow-y-auto custom-scrollbar flex-1 overscroll-contain">
                <ClientMetricsView
                  client={selected}
                  preset={preset}
                  setPreset={setPreset}
                  insights={insights}
                  loading={loading}
                  onRefresh={() => loadInsights(true)}
                  onUnlink={handleUnlink}
                  onClose={() => setIsMobileModalOpen(false)}
                  isModal={true}
                />
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* MODAL PARA CONFIGURAR / TROCAR TOKEN DA META */}
      <AnimatePresence>
        {isTokenModalOpen && (
          <div className="fixed inset-0 z-[150] flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="absolute inset-0 uv-scrim"
              onClick={() => setIsTokenModalOpen(false)}
            />
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 10 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 10 }}
              className="relative uv-glass-overlay rounded-2xl w-full max-w-md p-5 sm:p-6 z-10"
            >
              <div className="flex items-center justify-between pb-3 border-b border-line">
                <div className="flex items-center gap-2">
                  <Key className="w-5 h-5 text-accent" />
                  <h3 className="font-bold text-lg text-fg">Token da Meta Ads</h3>
                </div>
                <button
                  onClick={() => setIsTokenModalOpen(false)}
                  className="p-1 rounded-full hover:bg-surface-2 text-muted hover:text-fg transition-colors cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <form onSubmit={handleSaveToken} className="mt-4 space-y-4">
                <div>
                  <label className="block text-xs font-medium text-muted mb-1.5">
                    Cole o novo Token de Acesso da Meta
                  </label>
                  <textarea
                    rows={4}
                    value={tokenInput}
                    onChange={(e) => setTokenInput(e.target.value)}
                    placeholder="EAAY..."
                    required
                    className="w-full rounded-xl uv-glass-input p-3 text-xs sm:text-sm text-fg font-mono focus:outline-none focus:ring-2 focus:ring-accent/60 resize-none break-all"
                  />
                  <p className="text-[11px] text-muted mt-1 leading-relaxed">
                    Você pode gerar este token em <b>Gerenciador de Negócios ➔ Usuários do sistema</b> ou no <b>Graph API Explorer</b> com a permissão <code>ads_read</code>.
                  </p>
                </div>

                {tokenFeedback.text && (
                  <div
                    className={`p-3 rounded-xl text-xs ${
                      tokenFeedback.type === 'success'
                        ? 'bg-pos/15 text-pos border border-pos/30'
                        : 'bg-neg/15 text-neg border border-neg/30'
                    }`}
                  >
                    {tokenFeedback.text}
                  </div>
                )}

                <div className="flex items-center justify-end gap-2 pt-2 border-t border-line">
                  <button
                    type="button"
                    onClick={() => setIsTokenModalOpen(false)}
                    className="px-4 py-2 rounded-xl uv-glass-btn text-xs sm:text-sm font-medium text-fg cursor-pointer"
                  >
                    Cancelar
                  </button>
                  <button
                    type="submit"
                    disabled={savingToken || !tokenInput.trim()}
                    className="px-4 py-2 rounded-xl bg-accent text-white text-xs sm:text-sm font-medium disabled:opacity-50 cursor-pointer inline-flex items-center gap-1.5 hover:opacity-90"
                  >
                    {savingToken && <RefreshCw className="w-3.5 h-3.5 animate-spin" />}
                    <span>{savingToken ? 'Salvando…' : 'Salvar e Conectar'}</span>
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
