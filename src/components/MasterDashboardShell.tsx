import React, { useMemo, useState } from 'react';
import {
  Home,
  Users,
  Network,
  ArrowDownCircle,
  ArrowUpCircle,
  BarChart3,
  FileSpreadsheet,
  Activity,
  UserCircle,
  Bell,
  LogOut,
  Globe,
  Menu,
  X,
  Crown,
  Search,
  Lock,
  Plus,
  RefreshCw,
  Key,
  Ban,
  Check,
  CheckCircle2,
  AlertCircle,
  Wallet,
  Eye,
  EyeOff,
  Copy,
  History,
  Edit3,
} from 'lucide-react';
import type {
  Language,
  MasterAccount,
  MasterDashboardDataset,
  MasterNavTab,
  MasterPlayerRow,
} from '../types';
import { NAV_LABELS, t } from '../i18n/masterStrings';
import {
  changeMasterOwnPassword,
  createMaster2Direct,
  createMasterPlayer,
  resetMasterPlayerPassword,
  submitMasterTransaction,
  submitMasterWalletTransfer,
  updateMasterPlayerNickname,
  updateMasterPlayerStatus,
  type OverviewFilterParams,
} from '../utils/apiConfig';
import { MasterReportsPanel } from './MasterReportsPanel';
import { MasterResultsPanel } from './MasterResultsPanel';
import { DateFilterBar, type DateFilterValue } from './DateFilterBar';

interface MasterDashboardShellProps {
  master: MasterAccount;
  dataset: MasterDashboardDataset;
  lang: Language;
  isRefreshing: boolean;
  overviewError?: string | null;
  onRefresh: (filter?: OverviewFilterParams) => Promise<void>;
  onToggleLang: () => void;
  onLogout: () => void;
}

const formatKhr = (n: number) => `${Math.round(n).toLocaleString()}៛`;

export const MasterDashboardShell: React.FC<MasterDashboardShellProps> = ({
  master,
  dataset,
  lang,
  isRefreshing,
  overviewError,
  onRefresh,
  onToggleLang,
  onLogout,
}) => {
  const isMaster1 = master.role === 'MASTER_1';
  const inheritedPrefix =
    master.usernamePrefix || (isMaster1 ? master.username.toLowerCase() : master.username);
  const [activeTab, setActiveTab] = useState<MasterNavTab>('dashboard');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [playerQuery, setPlayerQuery] = useState('');
  const [toast, setToast] = useState<{ type: 'success' | 'error'; msg: string } | null>(null);
  const [overviewFilter, setOverviewFilter] = useState<DateFilterValue>({
    period: 'all',
    year: 'all',
    month: 'all',
    day: 'all',
    startDate: '',
    endDate: '',
  });

  const toOverviewParams = (f: DateFilterValue): OverviewFilterParams => ({
    period: f.period,
    year: f.year !== 'all' ? f.year : undefined,
    month: f.month !== 'all' ? f.month : undefined,
    day: f.day !== 'all' ? f.day : undefined,
    startDate: f.period === 'custom' ? f.startDate : undefined,
    endDate: f.period === 'custom' ? f.endDate : undefined,
  });

  const applyOverviewFilter = (next: DateFilterValue) => {
    setOverviewFilter(next);
    if (next.period === 'custom' && (!next.startDate || !next.endDate)) return;
    void onRefresh(toOverviewParams(next));
  };

  const resetOverviewFilter = () => {
    const def: DateFilterValue = {
      period: 'all',
      year: 'all',
      month: 'all',
      day: 'all',
      startDate: '',
      endDate: '',
    };
    setOverviewFilter(def);
    void onRefresh(toOverviewParams(def));
  };

  // Create New Player Modal State (Available for BOTH Master 1 and Master 2)
  const [showCreatePlayer, setShowCreatePlayer] = useState(false);
  const [newPlayerSuffix, setNewPlayerSuffix] = useState('');
  const [newPlayerNickname, setNewPlayerNickname] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [newConfirmPassword, setNewConfirmPassword] = useState('');
  const [showCreatePass, setShowCreatePass] = useState(false);
  const [newStatus, setNewStatus] = useState<'active' | 'disabled'>('active');
  const [creatingPlayer, setCreatingPlayer] = useState(false);
  const [createPlayerErr, setCreatePlayerErr] = useState<string | null>(null);

  // Reset Player Password Modal
  const [resetTarget, setResetTarget] = useState<MasterPlayerRow | null>(null);
  const [resetPass, setResetPass] = useState('');
  const [resettingPass, setResettingPass] = useState(false);

  // Master Self-Service Change Password State (My Profile)
  const [profileCurrentPass, setProfileCurrentPass] = useState('');
  const [profileNewPass, setProfileNewPass] = useState('');
  const [profileConfirmPass, setProfileConfirmPass] = useState('');
  const [showProfilePass, setShowProfilePass] = useState(false);
  const [changingProfilePass, setChangingProfilePass] = useState(false);
  const [profilePassErr, setProfilePassErr] = useState<string | null>(null);
  const [profilePassSuccess, setProfilePassSuccess] = useState<string | null>(null);

  // Create Master 2 Modal (Master 1 only)
  const [showRequestM2, setShowRequestM2] = useState(false);
  const [reqM2Suffix, setReqM2Suffix] = useState('');
  const [reqM2Display, setReqM2Display] = useState('');
  const [reqM2Nickname, setReqM2Nickname] = useState('');
  const [reqM2Pass, setReqM2Pass] = useState('');
  const [reqM2ConfirmPass, setReqM2ConfirmPass] = useState('');
  const [showReqM2Pass, setShowReqM2Pass] = useState(false);
  const [reqM2Note, setReqM2Note] = useState('');
  const [createM2Err, setCreateM2Err] = useState<string | null>(null);
  const [submittingM2Req, setSubmittingM2Req] = useState(false);

  // One-Time Initial Credential Reveal Modal (cleared immediately when closed)
  const [createdCredentialModal, setCreatedCredentialModal] = useState<{
    roleLabel: string;
    username: string;
    password: string;
    statusNote: string;
  } | null>(null);

  // My Wallet Transfer State
  const [walletTargetType, setWalletTargetType] = useState<'player' | 'master2'>('player');
  const [walletTargetId, setWalletTargetId] = useState('');
  const [walletDirection, setWalletDirection] = useState<'deposit' | 'withdraw'>('deposit');
  const [walletAmount, setWalletAmount] = useState('');
  const [walletNote, setWalletNote] = useState('');
  const [walletConfirming, setWalletConfirming] = useState(false);
  const [submittingWallet, setSubmittingWallet] = useState(false);

  // Scoped Deposit / Withdrawal Form State
  const [txPlayerId, setTxPlayerId] = useState('');
  const [txAmount, setTxAmount] = useState('');
  const [txMethod, setTxMethod] = useState('ABA Bank');
  const [txNote, setTxNote] = useState('');
  const [submittingTx, setSubmittingTx] = useState(false);

  const showToast = (type: 'success' | 'error', msg: string) => {
    setToast({ type, msg });
    setTimeout(() => setToast(null), 4500);
  };

  const allowedNavItems = useMemo(() => {
    const items: { id: MasterNavTab; icon: React.ComponentType<{ className?: string }> }[] = [
      { id: 'dashboard', icon: Home },
      { id: 'wallet', icon: Wallet },
      { id: 'players', icon: Users },
      ...(isMaster1 ? [{ id: 'master2' as MasterNavTab, icon: Network }] : []),
      { id: 'deposits', icon: ArrowDownCircle },
      { id: 'withdrawals', icon: ArrowUpCircle },
      { id: 'bets', icon: BarChart3 },
      { id: 'results', icon: History },
      { id: 'reports', icon: FileSpreadsheet },
      { id: 'activity', icon: Activity },
      { id: 'profile', icon: UserCircle },
    ];
    return items;
  }, [isMaster1]);

  const filteredPlayers = useMemo(() => {
    const q = playerQuery.trim().toLowerCase();
    if (!q) return dataset.players;
    return dataset.players.filter(
      (p) =>
        p.username.toLowerCase().includes(q) ||
        p.id.toLowerCase().includes(q) ||
        p.displayName.toLowerCase().includes(q) ||
        (p.nickname || '').toLowerCase().includes(q)
    );
  }, [dataset.players, playerQuery]);

  const handleSelectTab = (tab: MasterNavTab) => {
    if (tab === 'master2' && !isMaster1) return;
    setActiveTab(tab);
    setMobileMenuOpen(false);
  };

  const handleCreatePlayerSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setCreatePlayerErr(null);
    const cleanSuffix = newPlayerSuffix.trim();
    if (!cleanSuffix || !/^[a-zA-Z0-9_]+$/.test(cleanSuffix)) {
      setCreatePlayerErr(
        t(
          lang,
          'សូមបញ្ចូលផ្នែកខាងក្រោយឈ្មោះ (Suffix) ជាអក្សរ ឬលេខ (ឧ. P01)!',
          'Suffix must contain only letters, numbers, or underscore (e.g. P01).'
        )
      );
      return;
    }
    const previewFull = `${inheritedPrefix}${cleanSuffix}`;
    if (previewFull.length < 3 || previewFull.length > 32) {
      setCreatePlayerErr('Total username length must be 3 to 32 characters.');
      return;
    }
    if (newPassword.length < 6) {
      setCreatePlayerErr(
        t(lang, 'ពាក្យសម្ងាត់ត្រូវមានយ៉ាងតិច ៦ តួអក្សរ!', 'Password must be at least 6 characters.')
      );
      return;
    }
    if (newPassword !== newConfirmPassword) {
      setCreatePlayerErr(
        t(lang, 'ពាក្យសម្ងាត់បញ្ជាក់មិនដូចគ្នាទេ!', 'Passwords do not match.')
      );
      return;
    }

    setCreatingPlayer(true);
    const res = await createMasterPlayer({
      suffix: cleanSuffix,
      nickname: newPlayerNickname.trim() || undefined,
      password: newPassword,
      status: newStatus,
    });
    setCreatingPlayer(false);

    if (!res.ok) {
      setCreatePlayerErr(res.error || 'Failed to create player.');
      return;
    }

    const createdPass = newPassword;
    setNewPlayerSuffix('');
    setNewPlayerNickname('');
    setNewPassword('');
    setNewConfirmPassword('');
    setNewStatus('active');
    setShowCreatePlayer(false);
    await onRefresh();
    setCreatedCredentialModal({
      roleLabel: 'PLAYER',
      username: previewFull,
      password: createdPass,
      statusNote: t(
        lang,
        'គណនីអ្នកលេងត្រូវបានបង្កើត និងអាចចូលលេងនៅ lotto12.win បានភ្លាមៗ (ប្រសិនបើ Active)។',
        'Player account created and ready for lotto12.win login (when active).'
      ),
    });
    showToast(
      'success',
      res.message || t(lang, `បង្កើតអ្នកលេង ${previewFull} ដោយជោគជ័យ!`, `Player ${previewFull} created successfully!`)
    );
  };

  const handleEditPlayerNickname = async (p: MasterPlayerRow) => {
    const next = window.prompt(
      t(
        lang,
        `ឈ្មោះហៅក្រៅ (Nickname) សម្រាប់ ${p.username}:`,
        `Nickname for ${p.username} (leave blank to fallback to username):`
      ),
      p.nickname || ''
    );
    if (next === null) return;
    const res = await updateMasterPlayerNickname(p.id, next.trim());
    if (!res.ok) {
      showToast('error', res.error || 'Failed to update nickname.');
      return;
    }
    await onRefresh();
    showToast('success', `${p.username} nickname updated.`);
  };

  const handleTogglePlayerStatus = async (p: MasterPlayerRow) => {
    const nextStatus = p.status === 'active' ? 'disabled' : 'active';
    const res = await updateMasterPlayerStatus(p.id, nextStatus);
    if (!res.ok) {
      showToast('error', res.error || 'Failed to update status.');
      return;
    }
    await onRefresh();
    showToast('success', `${p.username} -> ${nextStatus}`);
  };

  const handleResetPasswordSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!resetTarget) return;
    if (resetPass.length < 6) {
      showToast('error', 'Password must be at least 6 characters.');
      return;
    }
    setResettingPass(true);
    const res = await resetMasterPlayerPassword(resetTarget.id, resetPass);
    setResettingPass(false);
    if (!res.ok) {
      showToast('error', res.error || 'Failed to reset password.');
      return;
    }
    setResetPass('');
    setResetTarget(null);
    showToast('success', `Password updated for ${resetTarget.username}.`);
  };

  const handleResetProfilePasswordForm = () => {
    setProfileCurrentPass('');
    setProfileNewPass('');
    setProfileConfirmPass('');
    setProfilePassErr(null);
    setProfilePassSuccess(null);
    setShowProfilePass(false);
  };

  const handleProfilePasswordSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setProfilePassErr(null);
    setProfilePassSuccess(null);

    if (!profileCurrentPass) {
      setProfilePassErr(
        t(lang, 'សូមបញ្ចូលពាក្យសម្ងាត់បច្ចុប្បន្ន!', 'Current password is required.')
      );
      return;
    }
    if (profileNewPass.length < 6) {
      setProfilePassErr(
        t(lang, 'ពាក្យសម្ងាត់ថ្មីត្រូវមានយ៉ាងតិច ៦ តួអក្សរ!', 'New password must be at least 6 characters.')
      );
      return;
    }
    if (profileNewPass !== profileConfirmPass) {
      setProfilePassErr(
        t(lang, 'ពាក្យសម្ងាត់បញ្ជាក់មិនត្រូវគ្នាទេ!', 'Confirm new password does not match.')
      );
      return;
    }

    setChangingProfilePass(true);
    const res = await changeMasterOwnPassword({
      currentPassword: profileCurrentPass,
      newPassword: profileNewPass,
      confirmPassword: profileConfirmPass,
    });
    setChangingProfilePass(false);

    if (!res.ok) {
      setProfilePassErr(res.error || 'Failed to update password.');
      return;
    }

    setProfileCurrentPass('');
    setProfileNewPass('');
    setProfileConfirmPass('');
    const successMsg =
      res.message || t(lang, 'ផ្លាស់ប្តូរពាក្យសម្ងាត់បានជោគជ័យ!', 'Password updated successfully!');
    setProfilePassSuccess(successMsg);
    showToast('success', successMsg);
  };

  const handleRequestM2Submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setCreateM2Err(null);
    const cleanSuffix = reqM2Suffix.trim();
    if (!cleanSuffix || !/^[a-zA-Z0-9_]+$/.test(cleanSuffix)) {
      setCreateM2Err('Enter a valid alphanumeric suffix (e.g. Aa01).');
      return;
    }
    if (reqM2Pass.length < 6) {
      setCreateM2Err('Password must be at least 6 characters.');
      return;
    }
    if (reqM2Pass !== reqM2ConfirmPass) {
      setCreateM2Err('Passwords do not match.');
      return;
    }
    setSubmittingM2Req(true);
    const res = await createMaster2Direct({
      suffix: cleanSuffix,
      displayName: reqM2Nickname.trim() || reqM2Display.trim() || `${inheritedPrefix}${cleanSuffix}`,
      nickname: reqM2Nickname.trim() || undefined,
      password: reqM2Pass,
      note: reqM2Note.trim(),
    });
    setSubmittingM2Req(false);
    if (!res.ok) {
      setCreateM2Err(res.error || 'Failed to create Master 2 account.');
      return;
    }
    const createdUsername = res.username || `${inheritedPrefix}${cleanSuffix}`;
    const createdPass = reqM2Pass;
    setReqM2Suffix('');
    setReqM2Display('');
    setReqM2Nickname('');
    setReqM2Pass('');
    setReqM2ConfirmPass('');
    setReqM2Note('');
    setShowRequestM2(false);
    await onRefresh();
    setCreatedCredentialModal({
      roleLabel: 'MASTER_2',
      username: createdUsername,
      password: createdPass,
      statusNote:
        res.mode === 'created_active'
          ? t(
              lang,
              'គណនី Master 2 សកម្មភ្លាមៗ និងអាចចូលប្រើ masterlotto12.win ឬទទួលប្រាក់ផ្ទេរបាន!',
              'Master 2 account is ACTIVE immediately and appears in Wallet Transfer!'
            )
          : res.message ||
            t(
              lang,
              'សំណើត្រូវបានផ្ញើទៅ Owner Admin ដើម្បីអនុម័តមុនពេលចូលប្រើ។',
              'Submitted to Owner Admin for activation approval.'
            ),
    });
    showToast(
      'success',
      res.message || t(lang, `បង្កើតគណនី Master 2 ${createdUsername} ជោគជ័យ!`, `Master 2 ${createdUsername} created!`)
    );
  };

  const handleWalletTransferSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const fallbackTarget =
      walletTargetType === 'master2'
        ? dataset.subMaster2List[0]?.id || ''
        : dataset.players[0]?.id || '';
    const resolvedTargetId = walletTargetId || fallbackTarget;
    const numericAmount = Math.round(Number(walletAmount || 0));
    if (!resolvedTargetId || !Number.isFinite(numericAmount) || numericAmount <= 0) {
      showToast('error', t(lang, 'សូមជ្រើសរើសគណនី និងចំនួនទឹកប្រាក់ត្រឹមត្រូវ!', 'Select target account and valid positive amount.'));
      return;
    }
    if (!walletConfirming) {
      setWalletConfirming(true);
      return;
    }
    setSubmittingWallet(true);
    const refId = `WREF-${Date.now()}-${Math.random().toString(36).slice(2, 7).toUpperCase()}`;
    const res = await submitMasterWalletTransfer({
      targetType: walletTargetType,
      targetId: resolvedTargetId,
      direction: walletDirection,
      amount: numericAmount,
      referenceId: refId,
      note: walletNote.trim(),
    });
    setSubmittingWallet(false);
    if (!res.ok) {
      showToast('error', res.error || 'Transfer failed.');
      setWalletConfirming(false);
      return;
    }
    setWalletAmount('');
    setWalletNote('');
    setWalletConfirming(false);
    await onRefresh();
    showToast('success', `${walletDirection.toUpperCase()} ${formatKhr(numericAmount)} (${refId})`);
  };

  const handleTxSubmit = async (e: React.FormEvent, mode: 'deposit' | 'withdrawal') => {
    e.preventDefault();
    const targetId = txPlayerId || dataset.players[0]?.id || '';
    const amount = Math.round(Number(txAmount || 0));
    if (!targetId || !Number.isFinite(amount) || amount <= 0) {
      showToast('error', t(lang, 'សូមជ្រើសរើសអ្នកលេង និងចំនួនទឹកប្រាក់ត្រឹមត្រូវ!', 'Select player and valid positive amount.'));
      return;
    }
    setSubmittingTx(true);
    const refId = `MREF-${Date.now()}-${Math.random().toString(36).slice(2, 7).toUpperCase()}`;
    const res = await submitMasterTransaction({
      playerId: targetId,
      type: mode,
      amount,
      method: txMethod,
      referenceId: refId,
      note: txNote.trim(),
    });
    setSubmittingTx(false);
    if (!res.ok) {
      showToast('error', res.error || 'Transaction failed.');
      return;
    }
    setTxAmount('');
    setTxNote('');
    await onRefresh();
    showToast('success', `${mode.toUpperCase()} ${formatKhr(amount)} completed.`);
  };

  const renderSummaryCards = () => {
    const s = dataset.summary;
    const playerNet = s.playerNetWinLoss ?? -s.netWinLoss;
    const ownerNet = s.ownerNetWinLoss ?? s.netWinLoss;
    const periodLabel =
      dataset.startDate && dataset.endDate
        ? dataset.startDate === dataset.endDate
          ? dataset.startDate
          : `${dataset.startDate} → ${dataset.endDate}`
        : t(lang, 'ទាំងអស់', 'All Time');

    const cards = [
      {
        labelKm: isMaster1 ? 'អ្នកលេងផ្ទាល់សរុប (បច្ចុប្បន្ន)' : 'អ្នកលេងបានចាត់តាំងសរុប (បច្ចុប្បន្ន)',
        labelEn: isMaster1 ? 'Total Direct Players (Current)' : 'Total Assigned Players (Current)',
        value: String(s.totalPlayers),
        sub: t(lang, 'គណនីបច្ចុប្បន្ន', 'Live Account State'),
        accent: 'border-purple-400/35 text-white',
      },
      {
        labelKm: isMaster1 ? 'អ្នកលេងផ្ទាល់សកម្ម (បច្ចុប្បន្ន)' : 'អ្នកលេងសកម្ម (បច្ចុប្បន្ន)',
        labelEn: isMaster1 ? 'Active Direct Players (Current)' : 'Active Players (Current)',
        value: String(s.activePlayers),
        sub: t(lang, 'ស្ថានភាពសកម្ម', 'Active Status'),
        accent: 'border-emerald-400/35 text-emerald-300',
      },
      ...(isMaster1
        ? [
            {
              labelKm: 'គណនី Master 2 ក្រោមឱវាទ (បច្ចុប្បន្ន)',
              labelEn: 'Subordinate Master 2 Accounts (Current)',
              value: String(s.subordinateMaster2Count),
              sub: t(lang, 'គណនីក្រោមឱវាទ', 'Subordinate M2'),
              accent: 'border-amber-400/40 text-amber-300',
            },
          ]
        : []),
      {
        labelKm: isMaster1 ? 'សមតុល្យអ្នកលេងផ្ទាល់ (បច្ចុប្បន្ន)' : 'សមតុល្យអ្នកលេងបានចាត់តាំង (បច្ចុប្បន្ន)',
        labelEn: isMaster1 ? 'Direct Player Balances (Current)' : 'Assigned Player Balances (Current)',
        value: formatKhr(s.totalPlayerBalances),
        sub: t(lang, 'សមតុល្យបច្ចុប្បន្ន', 'Live Wallet Total'),
        accent: 'border-blue-400/35 text-blue-300',
      },
      {
        labelKm: 'ប្រាក់ដាក់ដែលអនុញ្ញាត',
        labelEn: 'Authorized Deposits',
        value: formatKhr(s.authorizedDeposits),
        sub: periodLabel,
        accent: 'border-emerald-500/30 text-emerald-400',
      },
      {
        labelKm: 'ប្រាក់ដកដែលអនុញ្ញាត',
        labelEn: 'Authorized Withdrawals',
        value: formatKhr(s.authorizedWithdrawals),
        sub: periodLabel,
        accent: 'border-amber-500/30 text-amber-300',
      },
      {
        labelKm: 'សកម្មភាពភ្នាល់ (Settled)',
        labelEn: 'Betting Activity',
        value: formatKhr(s.bettingTurnover),
        sub: `${s.settledBetsCount ?? 0} settled • ${s.pendingBetsCount ?? 0} pending (${periodLabel})`,
        accent: 'border-indigo-400/35 text-indigo-300',
      },
      {
        labelKm: 'អ្នកលេង Win/Loss',
        labelEn: 'Player Win/Loss',
        value: `${playerNet > 0 ? '+' : playerNet < 0 ? '-' : ''}${formatKhr(Math.abs(playerNet))}`,
        sub: periodLabel,
        accent:
          playerNet >= 0
            ? 'border-emerald-400/40 text-emerald-300'
            : 'border-rose-400/40 text-rose-300',
      },
      {
        labelKm: 'ម្ចាស់ប្រព័ន្ធ Owner Win/Loss',
        labelEn: 'Owner Win/Loss',
        value: `${ownerNet > 0 ? '+' : ownerNet < 0 ? '-' : ''}${formatKhr(Math.abs(ownerNet))}`,
        sub: periodLabel,
        accent:
          ownerNet >= 0
            ? 'border-emerald-400/40 text-emerald-400'
            : 'border-rose-400/40 text-rose-400',
      },
    ];

    return (
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4">
        {cards.map((c) => (
          <div
            key={c.labelEn}
            className={`rounded-2xl bg-[#140f33] border ${c.accent} p-4 shadow-lg shadow-purple-950/30`}
          >
            <div className="text-xs text-purple-200/80 font-medium">
              {t(lang, c.labelKm, c.labelEn)}
            </div>
            <div className="text-xl font-black font-mono mt-2">{c.value}</div>
            <div className="text-[10px] text-purple-300/75 mt-1 font-mono">{c.sub}</div>
          </div>
        ))}
      </div>
    );
  };

  const renderPlayersSection = () => (
    <div className="space-y-4">
      <div className="rounded-2xl bg-[#140f33] border border-purple-500/30 p-5">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
          <div>
            <h2 className="text-base font-black text-amber-300">
              {isMaster1
                ? t(lang, 'បញ្ជីអ្នកលេងផ្ទាល់ (Direct Players)', 'Direct Player List')
                : t(lang, 'អ្នកលេងដែលបានចាត់តាំង (Assigned Players)', 'My Assigned Players')}
            </h2>
            <p className="text-xs text-purple-200/75 mt-0.5">
              {isMaster1
                ? t(lang, 'គ្រប់គ្រងតែអ្នកលេងផ្ទាល់របស់អ្នកប៉ុណ្ណោះ', 'Scoped strictly to your direct players')
                : t(lang, 'គ្រប់គ្រងតែអ្នកលេងដែលបានបង្កើត ឬចាត់តាំងឱ្យអ្នកប៉ុណ្ណោះ', 'Scoped strictly to players belonging to your Master 2 account')}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-purple-300 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={playerQuery}
                onChange={(e) => setPlayerQuery(e.target.value)}
                data-testid="master-player-search"
                placeholder={t(lang, 'ស្វែងរកឈ្មោះ ឬ ID...', 'Search username or ID...')}
                className="pl-8 pr-3 py-1.5 rounded-xl bg-[#1c1545] border border-purple-500/35 text-xs text-white placeholder:text-purple-300/50 focus:outline-none focus:border-amber-400"
              />
            </div>
            <button
              type="button"
              data-testid="open-create-player-btn"
              onClick={() => {
                setCreatePlayerErr(null);
                setShowCreatePlayer(true);
              }}
              className="px-3.5 py-1.5 rounded-xl bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-400 hover:to-amber-500 text-[#120b2e] text-xs font-black flex items-center gap-1.5 shadow-md cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>{t(lang, '+ បង្កើតអ្នកលេងថ្មី', '+ Create New Player')}</span>
            </button>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs min-w-[700px]">
            <thead>
              <tr className="border-b border-purple-500/25 text-purple-300">
                <th className="py-2.5 px-3">Player ID</th>
                <th className="py-2.5 px-3">{t(lang, 'ឈ្មោះហៅក្រៅ', 'Nickname')}</th>
                <th className="py-2.5 px-3">{t(lang, 'ឈ្មោះគណនី', 'Username')}</th>
                <th className="py-2.5 px-3">{t(lang, 'បង្កើតដោយ', 'Created By')}</th>
                <th className="py-2.5 px-3 text-right">{t(lang, 'សមតុល្យ', 'Balance')}</th>
                <th className="py-2.5 px-3">{t(lang, 'ថ្ងៃបង្កើត', 'Created Date')}</th>
                <th className="py-2.5 px-3 text-center">{t(lang, 'ស្ថានភាព', 'Status')}</th>
                <th className="py-2.5 px-3 text-right">{t(lang, 'សកម្មភាព', 'Actions')}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-purple-500/15">
              {filteredPlayers.length === 0 ? (
                <tr>
                  <td colSpan={8} className="py-8 text-center text-purple-300/70">
                    {t(lang, 'មិនមានអ្នកលេងទេ។ សូមចុច + បង្កើតអ្នកលេងថ្មី។', 'No assigned players.')}
                  </td>
                </tr>
              ) : (
                filteredPlayers.map((p) => (
                  <tr key={p.id} data-testid={`master-player-row-${p.username}`} className="hover:bg-purple-900/20">
                    <td className="py-2.5 px-3 font-mono text-amber-300 font-bold">{p.id}</td>
                    <td className="py-2.5 px-3 font-bold text-amber-200">
                      {p.nickname || p.displayName || p.username}
                    </td>
                    <td className="py-2.5 px-3 font-bold text-white font-mono">{p.username}</td>
                    <td className="py-2.5 px-3 text-purple-200/80">
                      {p.createdByUsername || master.username}
                    </td>
                    <td className="py-2.5 px-3 text-right font-mono text-emerald-300 font-bold">
                      {formatKhr(p.balance)}
                    </td>
                    <td className="py-2.5 px-3 font-mono text-[11px] text-purple-300">
                      {p.createdAt}
                    </td>
                    <td className="py-2.5 px-3 text-center">
                      <span
                        className={`inline-block px-2 py-0.5 rounded-full text-[10px] font-bold ${
                          p.status === 'active'
                            ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30'
                            : 'bg-rose-500/20 text-rose-300 border border-rose-500/30'
                        }`}
                      >
                        {p.status}
                      </span>
                    </td>
                    <td className="py-2.5 px-3">
                      <div className="flex items-center justify-end gap-1.5">
                        <button
                          type="button"
                          data-testid={`master-edit-nickname-${p.username}`}
                          onClick={() => handleEditPlayerNickname(p)}
                          title={t(lang, 'កែប្រែឈ្មោះហៅក្រៅ', 'Edit Nickname')}
                          className="p-1.5 rounded-lg bg-purple-700/80 hover:bg-purple-600 text-white cursor-pointer"
                        >
                          <Edit3 className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setResetTarget(p);
                            setResetPass('');
                          }}
                          title="Reset Password"
                          className="p-1.5 rounded-lg bg-amber-500/80 hover:bg-amber-400 text-slate-950 cursor-pointer"
                        >
                          <Key className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleTogglePlayerStatus(p)}
                          title={p.status === 'active' ? 'Disable Player' : 'Activate Player'}
                          className={`p-1.5 rounded-lg cursor-pointer ${
                            p.status === 'active'
                              ? 'bg-rose-600/80 hover:bg-rose-500 text-white'
                              : 'bg-emerald-600/80 hover:bg-emerald-500 text-white'
                          }`}
                        >
                          {p.status === 'active' ? <Ban className="w-3.5 h-3.5" /> : <Check className="w-3.5 h-3.5" />}
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );

  const renderMaster2Section = () => {
    if (!isMaster1) {
      return (
        <div className="rounded-2xl bg-[#140f33] border border-rose-500/40 p-6 text-center">
          <Lock className="w-8 h-8 text-rose-400 mx-auto mb-2" />
          <div className="text-sm font-bold text-rose-200">
            {t(lang, 'គ្មានសិទ្ធិចូលប្រើទំព័រនេះទេ', 'Access Denied: Master 1 Permission Required')}
          </div>
        </div>
      );
    }

    return (
      <div className="space-y-4">
        <div className="rounded-2xl bg-[#140f33] border border-amber-400/35 p-5">
          <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
            <div>
              <h2 className="text-base font-black text-amber-300">
                {t(lang, 'គណនី Master 2 ក្រោមឱវាទរបស់ខ្ញុំ', 'My Subordinate Master 2 Accounts')}
              </h2>
              <p className="text-xs text-purple-200/75 mt-0.5">
                {master.canCreateMaster2 ?? true
                  ? t(
                      lang,
                      'Master 1 អាចបង្កើតគណនី Master 2 ដោយផ្ទាល់ក្រោមសិទ្ធិដែល Admin បានផ្តល់ឱ្យ',
                      'Authorized Master 1 can create active subordinate Master 2 accounts directly (controlled by Owner Admin)'
                    )
                  : t(
                      lang,
                      'ការបង្កើតផ្ទាល់ត្រូវការការអនុម័តពី Owner Admin',
                      'Direct creation disabled by Admin — new Master 2 accounts require Admin approval'
                    )}
              </p>
            </div>
            <button
              type="button"
              data-testid="open-create-master2-btn"
              onClick={() => {
                setCreateM2Err(null);
                setShowRequestM2(true);
              }}
              className="px-3.5 py-2 rounded-xl bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-400 hover:to-amber-500 text-[#120b2e] text-xs font-black flex items-center gap-1.5 shadow-md cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>{t(lang, '+ បង្កើត Master 2', '+ Create Master 2')}</span>
            </button>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs min-w-[600px]">
              <thead>
                <tr className="border-b border-purple-500/25 text-purple-300">
                  <th className="py-2.5 px-3">Master 2 ID</th>
                  <th className="py-2.5 px-3">{t(lang, 'ឈ្មោះហៅក្រៅ', 'Nickname')}</th>
                  <th className="py-2.5 px-3">{t(lang, 'ឈ្មោះគណនី', 'Username')}</th>
                  <th className="py-2.5 px-3 text-center">{t(lang, 'អ្នកលេង', 'Assigned Players')}</th>
                  <th className="py-2.5 px-3 text-right">{t(lang, 'សមតុល្យសរុប', 'Player Balances')}</th>
                  <th className="py-2.5 px-3 text-center">{t(lang, 'ស្ថានភាព', 'Status')}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-purple-500/15">
                {dataset.subMaster2List.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="py-6 text-center text-purple-300/70">
                      {t(lang, 'មិនទាន់មានគណនី Master 2 ក្រោមឱវាទទេ។', 'No subordinate Master 2 accounts yet.')}
                    </td>
                  </tr>
                ) : (
                  dataset.subMaster2List.map((m2) => (
                    <tr key={m2.id} className="hover:bg-purple-900/20">
                      <td className="py-2.5 px-3 font-mono text-amber-300 font-bold">{m2.id}</td>
                      <td className="py-2.5 px-3 font-bold text-amber-200">
                        {m2.nickname || m2.displayName || m2.username}
                      </td>
                      <td className="py-2.5 px-3 font-bold text-white font-mono">{m2.username}</td>
                      <td className="py-2.5 px-3 text-center font-mono">{m2.assignedPlayersCount}</td>
                      <td className="py-2.5 px-3 text-right font-mono text-emerald-300">
                        {formatKhr(m2.totalPlayerBalances)}
                      </td>
                      <td className="py-2.5 px-3 text-center">
                        <span
                          className={`inline-block px-2 py-0.5 rounded-full text-[10px] font-bold ${
                            m2.status === 'active'
                              ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30'
                              : 'bg-rose-500/20 text-rose-300 border border-rose-500/30'
                          }`}
                        >
                          {m2.status}
                        </span>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>

          {dataset.masterRequests.length > 0 && (
            <div className="mt-5 pt-4 border-t border-purple-500/20">
              <div className="text-xs font-bold text-purple-200 mb-2">
                {t(lang, 'សំណើ Master 2 ដែលបានផ្ញើ', 'Submitted Master 2 Requests')}
              </div>
              <div className="space-y-1.5 text-xs">
                {dataset.masterRequests.map((r) => (
                  <div
                    key={r.id}
                    className="rounded-xl bg-[#1c1545] border border-purple-500/20 px-3 py-2 flex items-center justify-between"
                  >
                    <span>
                      <strong className="text-white">{r.targetUsername}</strong> ({r.displayName})
                    </span>
                    <span className="font-mono text-[11px] text-amber-300 uppercase">{r.status}</span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    );
  };

  const renderFinanceLayout = (mode: 'deposit' | 'withdrawal') => (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
      <form
        onSubmit={(e) => handleTxSubmit(e, mode)}
        className="rounded-2xl bg-[#140f33] border border-purple-500/30 p-5 space-y-3"
      >
        <h3 className="text-sm font-black text-amber-300">
          {mode === 'deposit'
            ? t(lang, 'ទម្រង់ដាក់ប្រាក់អ្នកលេង', 'Player Deposit Form')
            : t(lang, 'ទម្រង់ដកប្រាក់អ្នកលេង', 'Player Withdrawal Form')}
        </h3>
        <div>
          <label className="block text-[11px] text-purple-200 mb-1">
            {t(lang, 'ជ្រើសរើសអ្នកលេង', 'Select Scoped Player')}
          </label>
          <select
            value={txPlayerId || dataset.players[0]?.id || ''}
            onChange={(e) => setTxPlayerId(e.target.value)}
            className="w-full px-3 py-2 rounded-xl bg-[#1c1545] border border-purple-500/30 text-xs text-white"
          >
            {dataset.players.length === 0 ? (
              <option value="">No assigned players</option>
            ) : (
              dataset.players.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.username} ({p.id}) — {formatKhr(p.balance)}
                </option>
              ))
            )}
          </select>
        </div>
        <div>
          <label className="block text-[11px] text-purple-200 mb-1">
            {t(lang, 'ចំនួនទឹកប្រាក់ (រៀល)', 'Amount (KHR)')}
          </label>
          <input
            type="number"
            min={1}
            value={txAmount}
            onChange={(e) => setTxAmount(e.target.value)}
            placeholder="10000"
            className="w-full px-3 py-2 rounded-xl bg-[#1c1545] border border-purple-500/30 text-xs text-white"
          />
        </div>
        <div>
          <label className="block text-[11px] text-purple-200 mb-1">
            {t(lang, 'វិធីសាស្ត្រទូទាត់', 'Method')}
          </label>
          <select
            value={txMethod}
            onChange={(e) => setTxMethod(e.target.value)}
            className="w-full px-3 py-2 rounded-xl bg-[#1c1545] border border-purple-500/30 text-xs text-white"
          >
            <option value="ABA Bank">ABA Bank</option>
            <option value="Wing">Wing</option>
            <option value="ACLEDA">ACLEDA</option>
            <option value="Cash">Cash</option>
          </select>
        </div>
        <div>
          <label className="block text-[11px] text-purple-200 mb-1">
            {t(lang, 'កំណត់សម្គាល់', 'Note')}
          </label>
          <input
            type="text"
            value={txNote}
            onChange={(e) => setTxNote(e.target.value)}
            placeholder="Optional note..."
            className="w-full px-3 py-2 rounded-xl bg-[#1c1545] border border-purple-500/30 text-xs text-white"
          />
        </div>
        <button
          type="submit"
          disabled={submittingTx || dataset.players.length === 0}
          className="w-full py-2.5 rounded-xl bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-400 hover:to-amber-500 disabled:opacity-50 text-[#120b2e] text-xs font-black cursor-pointer"
        >
          {submittingTx
            ? t(lang, 'កំពុងដំណើរការ...', 'Processing...')
            : mode === 'deposit'
            ? t(lang, 'បញ្ជាក់ការដាក់ប្រាក់', 'Submit Deposit')
            : t(lang, 'បញ្ជាក់ការដកប្រាក់', 'Submit Withdrawal')}
        </button>
      </form>

      <div className="lg:col-span-2 rounded-2xl bg-[#140f33] border border-purple-500/30 p-5">
        <h3 className="text-sm font-black text-white mb-3">
          {t(lang, 'ប្រវត្តិប្រតិបត្តិការហិរញ្ញវត្ថុ', 'Scoped Financial Transaction History')}
        </h3>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs min-w-[540px]">
            <thead>
              <tr className="border-b border-purple-500/25 text-purple-300">
                <th className="py-2 px-2">Ref / ID</th>
                <th className="py-2 px-2">Player</th>
                <th className="py-2 px-2">Type</th>
                <th className="py-2 px-2 text-right">Amount</th>
                <th className="py-2 px-2">Status</th>
                <th className="py-2 px-2">Time</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-purple-500/15">
              {dataset.transactions.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-6 text-center text-purple-300/70">
                    {t(lang, 'មិនមានប្រតិបត្តិការទេ។', 'No transactions.')}
                  </td>
                </tr>
              ) : (
                dataset.transactions.map((tx) => (
                  <tr key={tx.id}>
                    <td className="py-2 px-2 font-mono text-amber-300">{tx.referenceId || tx.id}</td>
                    <td className="py-2 px-2 font-bold">{tx.userName}</td>
                    <td className="py-2 px-2 uppercase text-[11px]">{tx.type}</td>
                    <td className="py-2 px-2 text-right font-mono">{formatKhr(tx.amount)}</td>
                    <td className="py-2 px-2">{tx.status}</td>
                    <td className="py-2 px-2 font-mono text-[11px] text-purple-300">
                      {tx.dateString || tx.timeString}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen w-full bg-[#09071a] text-white flex flex-col overflow-x-hidden">
      {/* Top Header */}
      <header className="sticky top-0 z-30 bg-[#120d2e]/95 backdrop-blur-md border-b border-purple-500/30 px-4 lg:px-6 py-3 flex items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <button
            type="button"
            data-testid="mobile-menu-toggle"
            onClick={() => setMobileMenuOpen((v) => !v)}
            className="lg:hidden p-2 rounded-xl bg-[#1c1545] border border-purple-500/30 text-purple-100 cursor-pointer"
            aria-label="Toggle Menu"
          >
            {mobileMenuOpen ? <X className="w-4 h-4" /> : <Menu className="w-4 h-4" />}
          </button>

          <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-amber-400 to-amber-600 p-0.5 shrink-0">
            <img
              src="/assets/aistudio/f8a5d8e0_4k.jpg"
              alt="Lottery12KH"
              className="w-full h-full object-cover rounded-[10px]"
            />
          </div>
          <div>
            <div className="text-xs sm:text-sm font-black tracking-wide text-amber-300 font-['Cinzel',serif]">
              LOTTERY12KH • MASTER MANAGEMENT
            </div>
            <div className="text-[11px] text-purple-300/80 hidden sm:block">
              {isMaster1
                ? t(lang, 'ផ្ទាំងគ្រប់គ្រង Master 1', 'Master 1 Hierarchy Workspace')
                : t(lang, 'ផ្ទាំងគ្រប់គ្រង Master 2', 'Master 2 Scoped Workspace')}
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2 sm:gap-3">
          <button
            type="button"
            onClick={() => onRefresh()}
            disabled={isRefreshing}
            className="p-2 rounded-xl bg-[#1c1545] hover:bg-[#261d5c] border border-purple-500/30 text-purple-200 cursor-pointer"
            title="Refresh Data"
          >
            <RefreshCw className={`w-4 h-4 ${isRefreshing ? 'animate-spin' : ''}`} />
          </button>

          <div className="hidden sm:flex items-center gap-2 px-3 py-1.5 rounded-xl bg-[#1c1545] border border-amber-400/35">
            <Wallet className="w-3.5 h-3.5 text-amber-400" />
            <span className="text-xs font-mono font-black text-emerald-300" data-testid="header-wallet-balance">
              {formatKhr(dataset.walletSummary.balance)}
            </span>
          </div>

          <div className="hidden sm:flex items-center gap-2 px-3 py-1.5 rounded-xl bg-[#1c1545] border border-purple-500/30">
            <span className="text-xs font-bold text-white" data-testid="header-username">
              {master.username}
            </span>
            <span
              data-testid="header-role-badge"
              className={`px-2 py-0.5 rounded-full text-[10px] font-black tracking-wider ${
                isMaster1
                  ? 'bg-amber-500/20 text-amber-300 border border-amber-400/40'
                  : 'bg-emerald-500/20 text-emerald-300 border border-emerald-400/40'
              }`}
            >
              {master.role}
            </span>
          </div>

          <button
            type="button"
            onClick={onToggleLang}
            data-testid="header-lang-toggle"
            className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl bg-[#1c1545] hover:bg-[#261d5c] border border-purple-500/30 text-xs font-semibold cursor-pointer"
          >
            <Globe className="w-3.5 h-3.5 text-amber-400" />
            <span>{lang === 'km' ? 'ខ្មែរ' : 'EN'}</span>
          </button>

          <div className="relative">
            <button
              type="button"
              onClick={() => setNotifOpen((v) => !v)}
              className="p-2 rounded-xl bg-[#1c1545] hover:bg-[#261d5c] border border-purple-500/30 text-purple-200 cursor-pointer relative"
              aria-label="Notifications"
            >
              <Bell className="w-4 h-4" />
            </button>
            {notifOpen && (
              <div className="absolute right-0 mt-2 w-72 rounded-2xl bg-[#140f33] border border-purple-500/40 shadow-2xl p-3 text-xs z-40">
                <div className="font-bold text-amber-300 mb-1.5">
                  {t(lang, 'ការជូនដំណឹង', 'Notifications')}
                </div>
                <div className="text-purple-200/80">
                  {t(
                    lang,
                    `ភ្ជាប់ទៅប្រព័ន្ធ Lottery12KH រួចរាល់ (${master.role})`,
                    `Connected to authoritative Lottery12KH backend (${master.role}).`
                  )}
                </div>
              </div>
            )}
          </div>

          <button
            type="button"
            onClick={onLogout}
            data-testid="master-logout-btn"
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-rose-500/15 hover:bg-rose-500/25 border border-rose-400/35 text-rose-200 text-xs font-bold cursor-pointer"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">{t(lang, 'ចាកចេញ', 'Logout')}</span>
          </button>
        </div>
      </header>

      {toast && (
        <div
          className={`fixed bottom-4 right-4 z-50 px-4 py-3 rounded-xl border shadow-xl text-xs font-bold flex items-center gap-2 ${
            toast.type === 'success'
              ? 'bg-emerald-950/95 border-emerald-400/50 text-emerald-200'
              : 'bg-rose-950/95 border-rose-400/50 text-rose-200'
          }`}
        >
          {toast.type === 'success' ? <CheckCircle2 className="w-4 h-4" /> : <AlertCircle className="w-4 h-4" />}
          <span>{toast.msg}</span>
        </div>
      )}

      <div className="flex-1 flex relative">
        <aside className="hidden lg:flex w-64 shrink-0 flex-col bg-[#110c2b] border-r border-purple-500/25 p-4 space-y-1.5">
          {allowedNavItems.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                data-testid={`nav-${item.id}`}
                onClick={() => handleSelectTab(item.id)}
                className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                  active
                    ? 'bg-gradient-to-r from-amber-500/25 to-purple-700/40 border border-amber-400/45 text-amber-300'
                    : 'text-purple-200/80 hover:bg-[#1b1442] hover:text-white border border-transparent'
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span>{t(lang, NAV_LABELS[item.id].km, NAV_LABELS[item.id].en)}</span>
              </button>
            );
          })}
        </aside>

        {mobileMenuOpen && (
          <div className="fixed inset-0 z-40 lg:hidden flex">
            <div className="fixed inset-0 bg-black/60" onClick={() => setMobileMenuOpen(false)} />
            <aside className="relative z-50 w-64 max-w-[80vw] bg-[#110c2b] border-r border-purple-500/35 p-4 space-y-1.5 overflow-y-auto">
              <div className="flex items-center justify-between pb-3 mb-2 border-b border-purple-500/20">
                <span className="text-xs font-black text-amber-300">{master.username}</span>
                <span className="px-2 py-0.5 rounded-full text-[10px] font-black bg-amber-500/20 text-amber-300">
                  {master.role}
                </span>
              </div>
              {allowedNavItems.map((item) => {
                const Icon = item.icon;
                const active = activeTab === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    data-testid={`mobile-nav-${item.id}`}
                    onClick={() => handleSelectTab(item.id)}
                    className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-xs font-bold cursor-pointer ${
                      active
                        ? 'bg-amber-500/20 border border-amber-400/40 text-amber-300'
                        : 'text-purple-200/80 hover:bg-[#1b1442]'
                    }`}
                  >
                    <Icon className="w-4 h-4 shrink-0" />
                    <span>{t(lang, NAV_LABELS[item.id].km, NAV_LABELS[item.id].en)}</span>
                  </button>
                );
              })}
            </aside>
          </div>
        )}

        <main className="flex-1 min-w-0 p-4 sm:p-6 space-y-5">
          {overviewError && (
            <div
              data-testid="overview-error-banner"
              className="rounded-xl bg-rose-500/15 border border-rose-500/40 px-4 py-2.5 text-xs text-rose-200 flex items-center justify-between gap-2"
            >
              <span>{overviewError}</span>
              <button
                type="button"
                onClick={() => void onRefresh(toOverviewParams(overviewFilter))}
                className="px-2.5 py-1 rounded-lg bg-rose-600 text-white font-bold cursor-pointer"
              >
                Retry
              </button>
            </div>
          )}

          {activeTab === 'dashboard' && (
            <div className="space-y-5" data-testid="master-dashboard-view">
              <div className="rounded-2xl bg-[#140f33] border border-purple-500/30 p-3.5 flex flex-wrap items-center justify-between gap-3">
                <div className="text-xs font-bold text-purple-200">
                  {t(lang, 'រយៈពេលសកម្មភាពផ្ទាំងគ្រប់គ្រង', 'Dashboard Activity Period')}{' '}
                  <span className="text-purple-300/75 font-normal">
                    ({t(lang, 'សមតុល្យបច្ចុប្បន្នមិនផ្លាស់ប្តូរទេ', 'Current balances remain live')})
                  </span>
                </div>
                <DateFilterBar
                  lang={lang}
                  compact
                  value={overviewFilter}
                  availableYears={dataset.availableYears}
                  loading={isRefreshing}
                  onChange={applyOverviewFilter}
                  onCheckReport={() => void onRefresh(toOverviewParams(overviewFilter))}
                  onReset={resetOverviewFilter}
                  onRefresh={() => void onRefresh(toOverviewParams(overviewFilter))}
                />
              </div>
              {renderSummaryCards()}
              {renderPlayersSection()}
              {isMaster1 && renderMaster2Section()}
            </div>
          )}

          {activeTab === 'wallet' && (
            <div className="space-y-5" data-testid="master-wallet-view">
              <div className="rounded-2xl bg-[#140f33] border border-purple-500/30 p-3.5 flex flex-wrap items-center justify-between gap-3">
                <div className="text-xs font-bold text-purple-200">
                  {t(lang, 'រយៈពេលប្រវត្តិកាបូបលុយ', 'Wallet History & Movement Period')}{' '}
                  <span className="text-purple-300/75 font-normal">
                    ({t(lang, 'សមតុល្យបច្ចុប្បន្នជាទិន្នន័យពិតបច្ចុប្បន្ន', 'Current Available Funds is always live')})
                  </span>
                </div>
                <DateFilterBar
                  lang={lang}
                  compact
                  value={overviewFilter}
                  availableYears={dataset.availableYears}
                  loading={isRefreshing}
                  onChange={applyOverviewFilter}
                  onCheckReport={() => void onRefresh(toOverviewParams(overviewFilter))}
                  onReset={resetOverviewFilter}
                  onRefresh={() => void onRefresh(toOverviewParams(overviewFilter))}
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-6 gap-3.5">
                <div className="rounded-2xl bg-[#140f33] border border-amber-400/45 p-4">
                  <div className="text-xs text-purple-200/80">
                    {t(lang, 'សមតុល្យកាបូបលុយបច្ចុប្បន្ន', 'Current Available Funds')}
                  </div>
                  <div data-testid="wallet-available-funds" className="text-xl font-black font-mono text-emerald-300 mt-1.5">
                    {formatKhr(dataset.walletSummary.balance)}
                  </div>
                  <div className="text-[10px] text-emerald-300/75 mt-1">LIVE BALANCE</div>
                </div>
                <div className="rounded-2xl bg-[#140f33] border border-purple-500/30 p-4">
                  <div className="text-xs text-purple-200/80">
                    {isMaster1
                      ? t(lang, 'ទទួលបានសរុប (Admin)', 'Total Funds Received')
                      : t(lang, 'ទទួលបានសរុប', 'Total Funds Received')}
                  </div>
                  <div data-testid="wallet-funds-received" className="text-lg font-black font-mono text-white mt-1.5">
                    {formatKhr(
                      isMaster1
                        ? dataset.walletSummary.fundsReceivedFromAdmin
                        : dataset.walletSummary.fundsReceived
                    )}
                  </div>
                </div>
                <div className="rounded-2xl bg-[#140f33] border border-purple-500/30 p-4">
                  <div className="text-xs text-purple-200/80">
                    {t(lang, 'ផ្ទេរចេញសរុប', 'Total Transferred Out')}
                  </div>
                  <div data-testid="wallet-funds-transferred" className="text-lg font-black font-mono text-blue-300 mt-1.5">
                    {formatKhr(
                      dataset.walletSummary.fundsTransferredOut ??
                        dataset.walletSummary.fundsTransferredToMaster2 +
                          dataset.walletSummary.fundsTransferredToPlayers
                    )}
                  </div>
                  {isMaster1 && (
                    <div className="text-[10px] text-purple-300/75 mt-1 font-mono">
                      M2: {formatKhr(dataset.walletSummary.fundsTransferredToMaster2)} • P:{' '}
                      {formatKhr(dataset.walletSummary.fundsTransferredToPlayers)}
                    </div>
                  )}
                </div>
                <div className="rounded-2xl bg-[#140f33] border border-purple-500/30 p-4">
                  <div className="text-xs text-purple-200/80">
                    {t(lang, 'ប្រាក់ដក/ត្រឡប់សរុប', 'Funds Recovered / Withdrawn')}
                  </div>
                  <div data-testid="wallet-funds-recovered" className="text-lg font-black font-mono text-purple-200 mt-1.5">
                    {formatKhr(dataset.walletSummary.fundsReturned)}
                  </div>
                </div>
                <div className="rounded-2xl bg-[#140f33] border border-purple-500/30 p-4">
                  <div className="text-xs text-purple-200/80">
                    {t(lang, 'ប្រតិបត្តិការរង់ចាំ', 'Pending Transactions')}
                  </div>
                  <div data-testid="wallet-pending-tx" className="text-lg font-black font-mono text-amber-300 mt-1.5">
                    {dataset.walletSummary.pendingTransactionsCount ?? 0}
                  </div>
                  <div className="text-[10px] text-purple-300/75 mt-1 font-mono">
                    {formatKhr(dataset.walletSummary.pendingTransactionsAmount ?? 0)}
                  </div>
                </div>
                <div className="rounded-2xl bg-[#140f33] border border-purple-500/30 p-4">
                  <div className="text-xs text-purple-200/80">
                    {t(lang, 'ចលនាកាបូបសុទ្ធ (រយៈពេល)', 'Net Wallet Movement')}
                  </div>
                  <div
                    data-testid="wallet-net-movement"
                    className={`text-lg font-black font-mono mt-1.5 ${
                      (dataset.walletSummary.netWalletMovement ?? 0) >= 0
                        ? 'text-emerald-300'
                        : 'text-rose-300'
                    }`}
                  >
                    {(dataset.walletSummary.netWalletMovement ?? 0) > 0 ? '+' : ''}
                    {formatKhr(dataset.walletSummary.netWalletMovement ?? 0)}
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
                <form
                  onSubmit={handleWalletTransferSubmit}
                  className="rounded-2xl bg-[#140f33] border border-amber-400/35 p-5 space-y-3"
                >
                  <h3 className="text-sm font-black text-amber-300 flex items-center gap-2">
                    <Wallet className="w-4 h-4" />
                    <span>{t(lang, 'កាបូបលុយរបស់ខ្ញុំ / Wallet Transfer', 'My Wallet Transfer')}</span>
                  </h3>
                  {isMaster1 && (
                    <div>
                      <label className="block text-[11px] text-purple-200 mb-1">Target Type</label>
                      <select
                        value={walletTargetType}
                        onChange={(e) => {
                          setWalletTargetType(e.target.value as 'player' | 'master2');
                          setWalletTargetId('');
                          setWalletConfirming(false);
                        }}
                        data-testid="wallet-target-type"
                        className="w-full px-3 py-2 rounded-xl bg-[#1c1545] border border-purple-500/30 text-xs text-white"
                      >
                        <option value="player">Direct Player</option>
                        <option value="master2">Subordinate Master 2</option>
                      </select>
                    </div>
                  )}
                  <div>
                    <label className="block text-[11px] text-purple-200 mb-1">
                      {walletTargetType === 'master2' ? 'Select Master 2' : 'Select Scoped Player'}
                    </label>
                    <select
                      value={
                        walletTargetId ||
                        (walletTargetType === 'master2'
                          ? dataset.subMaster2List.find((m2) => m2.status === 'active')?.id || ''
                          : dataset.players[0]?.id || '')
                      }
                      onChange={(e) => {
                        setWalletTargetId(e.target.value);
                        setWalletConfirming(false);
                      }}
                      data-testid="wallet-target-id"
                      className="w-full px-3 py-2 rounded-xl bg-[#1c1545] border border-purple-500/30 text-xs text-white"
                    >
                      {walletTargetType === 'master2' ? (
                        dataset.subMaster2List.filter((m2) => m2.status === 'active').length === 0 ? (
                          <option value="">No active Master 2 accounts</option>
                        ) : (
                          dataset.subMaster2List
                            .filter((m2) => m2.status === 'active')
                            .map((m2) => (
                              <option key={m2.id} value={m2.id}>
                                {m2.username} ({m2.id}) — {formatKhr(m2.balance)}
                              </option>
                            ))
                        )
                      ) : dataset.players.length === 0 ? (
                        <option value="">No assigned players</option>
                      ) : (
                        dataset.players.map((p) => (
                          <option key={p.id} value={p.id}>
                            {p.username} ({p.id}) — {formatKhr(p.balance)}
                          </option>
                        ))
                      )}
                    </select>
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        setWalletDirection('deposit');
                        setWalletConfirming(false);
                      }}
                      className={`py-2 rounded-xl text-xs font-black cursor-pointer border ${
                        walletDirection === 'deposit'
                          ? 'bg-emerald-600 border-emerald-400 text-white'
                          : 'bg-[#1c1545] border-purple-500/30 text-purple-200'
                      }`}
                    >
                      Deposit (Fund)
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setWalletDirection('withdraw');
                        setWalletConfirming(false);
                      }}
                      className={`py-2 rounded-xl text-xs font-black cursor-pointer border ${
                        walletDirection === 'withdraw'
                          ? 'bg-amber-600 border-amber-400 text-white'
                          : 'bg-[#1c1545] border-purple-500/30 text-purple-200'
                      }`}
                    >
                      Withdraw (Recover)
                    </button>
                  </div>
                  <input
                    type="number"
                    min={1}
                    value={walletAmount}
                    onChange={(e) => {
                      setWalletAmount(e.target.value);
                      setWalletConfirming(false);
                    }}
                    data-testid="wallet-amount"
                    placeholder="Amount (KHR)"
                    className="w-full px-3 py-2 rounded-xl bg-[#1c1545] border border-purple-500/30 text-xs text-white"
                  />
                  <input
                    type="text"
                    value={walletNote}
                    onChange={(e) => setWalletNote(e.target.value)}
                    placeholder="Note (optional)"
                    className="w-full px-3 py-2 rounded-xl bg-[#1c1545] border border-purple-500/30 text-xs text-white"
                  />
                  {walletConfirming && (
                    <div className="rounded-xl bg-amber-500/10 border border-amber-400/40 p-2.5 text-[11px] text-amber-200">
                      Confirm {walletDirection.toUpperCase()} of{' '}
                      <strong>{formatKhr(Number(walletAmount || 0))}</strong>?
                    </div>
                  )}
                  <button
                    type="submit"
                    disabled={submittingWallet}
                    data-testid="wallet-transfer-submit"
                    className={`w-full py-2.5 rounded-xl text-xs font-black cursor-pointer ${
                      walletDirection === 'deposit'
                        ? 'bg-emerald-600 hover:bg-emerald-500 text-white'
                        : 'bg-amber-500 hover:bg-amber-400 text-slate-950'
                    }`}
                  >
                    {submittingWallet
                      ? 'Processing...'
                      : walletConfirming
                      ? 'Confirm & Execute'
                      : 'Review Transfer'}
                  </button>
                </form>

                <div className="lg:col-span-2 rounded-2xl bg-[#140f33] border border-purple-500/30 p-5">
                  <h3 className="text-sm font-black text-white mb-3">
                    {t(lang, 'ប្រវត្តិផ្ទេរប្រាក់កាបូបលុយ', 'Wallet Ledger History')}
                  </h3>
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-xs min-w-[540px]">
                      <thead>
                        <tr className="border-b border-purple-500/25 text-purple-300">
                          <th className="py-2 px-2">Reference</th>
                          <th className="py-2 px-2">Source → Target</th>
                          <th className="py-2 px-2 text-right">Amount</th>
                          <th className="py-2 px-2">Date</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-purple-500/15">
                        {dataset.walletLedger.length === 0 ? (
                          <tr>
                            <td colSpan={4} className="py-6 text-center text-purple-300/70">
                              No wallet transfers yet.
                            </td>
                          </tr>
                        ) : (
                          dataset.walletLedger.map((w) => (
                            <tr key={w.id}>
                              <td className="py-2 px-2 font-mono text-amber-300">{w.referenceId}</td>
                              <td className="py-2 px-2">
                                {w.sourceUsername} → <strong>{w.targetUsername}</strong>
                              </td>
                              <td className="py-2 px-2 text-right font-mono text-emerald-300 font-bold">
                                {formatKhr(w.amount)}
                              </td>
                              <td className="py-2 px-2 font-mono text-[11px] text-purple-300">
                                {w.dateString}
                              </td>
                            </tr>
                          ))
                        )}
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>
            </div>
          )}

          {activeTab === 'players' && renderPlayersSection()}
          {activeTab === 'master2' && renderMaster2Section()}
          {activeTab === 'deposits' && renderFinanceLayout('deposit')}
          {activeTab === 'withdrawals' && renderFinanceLayout('withdrawal')}

          {activeTab === 'bets' && (
            <div className="rounded-2xl bg-[#140f33] border border-purple-500/30 p-5">
              <h2 className="text-base font-black text-amber-300 mb-3">
                {t(lang, 'កំណត់ត្រាភ្នាល់របស់អ្នកលេង', 'Scoped Betting Records')}
              </h2>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs min-w-[560px]">
                  <thead>
                    <tr className="border-b border-purple-500/25 text-purple-300">
                      <th className="py-2 px-2">Round</th>
                      <th className="py-2 px-2">Player</th>
                      <th className="py-2 px-2">Time</th>
                      <th className="py-2 px-2 text-right">Stake</th>
                      <th className="py-2 px-2 text-right">Payout</th>
                      <th className="py-2 px-2">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-purple-500/15">
                    {dataset.bets.length === 0 ? (
                      <tr>
                        <td colSpan={6} className="py-6 text-center text-purple-300/70">
                          {t(lang, 'មិនមានកំណត់ត្រាភ្នាល់ទេ។', 'No betting records.')}
                        </td>
                      </tr>
                    ) : (
                      dataset.bets.map((b) => (
                        <tr key={b.id}>
                          <td className="py-2 px-2 font-mono text-amber-300">{b.roundId}</td>
                          <td className="py-2 px-2 font-bold">{b.username || b.playerId}</td>
                          <td className="py-2 px-2 font-mono">{b.time}</td>
                          <td className="py-2 px-2 text-right font-mono">{formatKhr(b.totalStake)}</td>
                          <td className="py-2 px-2 text-right font-mono text-amber-300">
                            {formatKhr(b.totalPayout)}
                          </td>
                          <td className="py-2 px-2">{b.status}</td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {activeTab === 'results' && <MasterResultsPanel lang={lang} />}

          {activeTab === 'reports' && (
            <MasterReportsPanel
              master={master}
              lang={lang}
              availableYears={dataset.availableYears}
            />
          )}

          {activeTab === 'activity' && (
            <div className="rounded-2xl bg-[#140f33] border border-purple-500/30 p-5">
              <h2 className="text-base font-black text-amber-300 mb-3">
                {t(lang, 'កំណត់ហេតុសកម្មភាពគណនី', 'Account Activity Log')}
              </h2>
              <div className="space-y-2 text-xs">
                {dataset.activities.length === 0 ? (
                  <div className="py-6 text-center text-purple-300/70">No activity records yet.</div>
                ) : (
                  dataset.activities.map((a) => (
                    <div
                      key={a.id}
                      className="rounded-xl bg-[#1c1545] border border-purple-500/20 px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-2"
                    >
                      <div>
                        <span className="font-mono font-bold text-amber-300 mr-2">{a.action}</span>
                        <span className="text-white">{a.target}</span>
                      </div>
                      <span className="font-mono text-[11px] text-purple-300">{a.timestamp}</span>
                    </div>
                  ))
                )}
              </div>
            </div>
          )}

          {activeTab === 'profile' && (
            <div className="space-y-4 max-w-xl text-xs" data-testid="master-profile-panel">
              <div className="rounded-2xl bg-[#140f33] border border-purple-500/30 p-5 space-y-3">
                <h2 className="text-base font-black text-amber-300 flex items-center gap-2">
                  <Crown className="w-4 h-4" />
                  <span>{t(lang, 'ព័ត៌មានគណនី Master', 'Master Account Profile')}</span>
                </h2>
                <div className="grid grid-cols-2 gap-3 bg-[#1c1545] rounded-xl p-4 border border-purple-500/20">
                  <div>
                    <div className="text-purple-300">Account ID</div>
                    <div className="font-mono font-bold text-white mt-0.5">{master.id}</div>
                  </div>
                  <div>
                    <div className="text-purple-300">Role</div>
                    <div className="font-mono font-bold text-amber-300 mt-0.5">{master.role}</div>
                  </div>
                  <div>
                    <div className="text-purple-300 flex items-center gap-1">
                      <span>Username</span>
                      <Lock className="w-3 h-3 text-amber-300" />
                    </div>
                    <div
                      data-testid="profile-readonly-username"
                      className="font-bold text-white mt-0.5 font-mono"
                    >
                      {master.username}
                    </div>
                    <div className="text-[10px] text-purple-300/75 mt-0.5">
                      {t(
                        lang,
                        'ចាក់សោ (គ្រប់គ្រងដោយ Owner Admin)',
                        'Read-only (Controlled by Owner Admin)'
                      )}
                    </div>
                  </div>
                  <div>
                    <div className="text-purple-300">Parent Master</div>
                    <div className="font-mono text-purple-200 mt-0.5">
                      {master.parentMasterId || 'OWNER-ADMIN'}
                    </div>
                  </div>
                  <div>
                    <div className="text-purple-300">Status</div>
                    <div className="text-emerald-300 font-bold mt-0.5">{master.status}</div>
                  </div>
                  <div>
                    <div className="text-purple-300">Last Login</div>
                    <div className="font-mono text-purple-200 mt-0.5">{master.lastLogin || '—'}</div>
                  </div>
                </div>
              </div>

              {/* Change Password / ប្តូរពាក្យសម្ងាត់ */}
              <form
                onSubmit={handleProfilePasswordSubmit}
                data-testid="master-change-password-form"
                className="rounded-2xl bg-[#140f33] border border-amber-400/35 p-5 space-y-3"
              >
                <div className="flex items-center justify-between">
                  <h3 className="text-sm font-black text-amber-300 flex items-center gap-2">
                    <Key className="w-4 h-4" />
                    <span>{t(lang, 'ប្តូរពាក្យសម្ងាត់ / Change Password', 'Change Password / ប្តូរពាក្យសម្ងាត់')}</span>
                  </h3>
                  <button
                    type="button"
                    data-testid="toggle-profile-password-visibility"
                    onClick={() => setShowProfilePass((v) => !v)}
                    className="inline-flex items-center gap-1 text-[11px] text-purple-200 hover:text-white cursor-pointer"
                  >
                    {showProfilePass ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                    <span>{showProfilePass ? t(lang, 'លាក់', 'Hide') : t(lang, 'បង្ហាញ', 'Show')}</span>
                  </button>
                </div>

                {profilePassErr && (
                  <div
                    data-testid="profile-password-error"
                    className="rounded-xl bg-rose-500/15 border border-rose-500/40 px-3 py-2 text-xs text-rose-200 flex items-center gap-2"
                  >
                    <AlertCircle className="w-4 h-4 shrink-0" />
                    <span>{profilePassErr}</span>
                  </div>
                )}
                {profilePassSuccess && (
                  <div
                    data-testid="profile-password-success"
                    className="rounded-xl bg-emerald-500/15 border border-emerald-500/40 px-3 py-2 text-xs text-emerald-200 flex items-center gap-2"
                  >
                    <CheckCircle2 className="w-4 h-4 shrink-0" />
                    <span>{profilePassSuccess}</span>
                  </div>
                )}

                <div>
                  <label className="block text-[11px] font-bold text-purple-200 mb-1">
                    {t(lang, 'ពាក្យសម្ងាត់បច្ចុប្បន្ន (Current Password)', 'Current Password')}
                  </label>
                  <input
                    type={showProfilePass ? 'text' : 'password'}
                    data-testid="profile-current-password"
                    value={profileCurrentPass}
                    onChange={(e) => setProfileCurrentPass(e.target.value)}
                    placeholder="Enter current password"
                    className="w-full px-3 py-2 rounded-xl bg-[#1c1545] border border-purple-500/35 text-xs text-white"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-purple-200 mb-1">
                    {t(lang, 'ពាក្យសម្ងាត់ថ្មី (New Password)', 'New Password')}
                  </label>
                  <input
                    type={showProfilePass ? 'text' : 'password'}
                    data-testid="profile-new-password"
                    value={profileNewPass}
                    onChange={(e) => setProfileNewPass(e.target.value)}
                    placeholder="Min 6 characters"
                    className="w-full px-3 py-2 rounded-xl bg-[#1c1545] border border-purple-500/35 text-xs text-white"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-purple-200 mb-1">
                    {t(lang, 'បញ្ជាក់ពាក្យសម្ងាត់ថ្មី (Confirm New Password)', 'Confirm New Password')}
                  </label>
                  <input
                    type={showProfilePass ? 'text' : 'password'}
                    data-testid="profile-confirm-password"
                    value={profileConfirmPass}
                    onChange={(e) => setProfileConfirmPass(e.target.value)}
                    placeholder="Re-enter new password"
                    className="w-full px-3 py-2 rounded-xl bg-[#1c1545] border border-purple-500/35 text-xs text-white"
                  />
                </div>

                <div className="flex items-center justify-end gap-2 pt-1">
                  <button
                    type="button"
                    data-testid="profile-password-cancel"
                    onClick={handleResetProfilePasswordForm}
                    className="px-4 py-2 rounded-xl bg-purple-900/50 hover:bg-purple-800/60 text-xs font-bold text-purple-200 cursor-pointer"
                  >
                    {t(lang, 'បោះបង់', 'Cancel')}
                  </button>
                  <button
                    type="submit"
                    data-testid="profile-password-submit"
                    disabled={changingProfilePass}
                    className="px-4 py-2 rounded-xl bg-gradient-to-r from-amber-500 to-amber-600 text-slate-950 text-xs font-black cursor-pointer disabled:opacity-60"
                  >
                    {changingProfilePass
                      ? t(lang, 'កំពុងរក្សាទុក...', 'Saving...')
                      : t(lang, 'រក្សាទុកពាក្យសម្ងាត់ថ្មី', 'Save New Password')}
                  </button>
                </div>
              </form>
            </div>
          )}
        </main>
      </div>

      {/* Create New Player Modal */}
      {showCreatePlayer && (
        <div className="fixed inset-0 z-50 bg-black/70 flex items-center justify-center p-4">
          <form
            onSubmit={handleCreatePlayerSubmit}
            className="w-full max-w-md rounded-2xl bg-[#140f33] border border-amber-400/40 p-6 space-y-4 shadow-2xl"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-base font-black text-amber-300">
                {t(lang, 'បង្កើតគណនីអ្នកលេងថ្មី', 'Create New Player')}
              </h3>
              <button
                type="button"
                onClick={() => setShowCreatePlayer(false)}
                className="text-purple-300 hover:text-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {createPlayerErr && (
              <div className="rounded-xl bg-rose-500/15 border border-rose-400/40 p-3 text-xs text-rose-200">
                {createPlayerErr}
              </div>
            )}

            <div>
              <label className="block text-xs font-bold text-purple-200 mb-1">
                {t(lang, 'បុព្វបទគណនី (Inherited Prefix)', 'Inherited Username Prefix')}
              </label>
              <input
                type="text"
                readOnly
                value={inheritedPrefix}
                data-testid="create-player-prefix"
                className="w-full px-3 py-2 rounded-xl bg-[#0e0a26] border border-purple-500/25 text-xs font-mono text-amber-300 font-bold"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-purple-200 mb-1">
                {t(lang, 'ផ្នែកខាងក្រោយ (Editable Suffix)', 'Username Suffix')}
              </label>
              <input
                type="text"
                data-testid="create-player-suffix"
                value={newPlayerSuffix}
                onChange={(e) => setNewPlayerSuffix(e.target.value)}
                placeholder={isMaster1 ? 'e.g. P01' : 'e.g. P02'}
                className="w-full px-3 py-2 rounded-xl bg-[#1c1545] border border-purple-500/35 text-xs text-white"
              />
              <div className="mt-1 text-[11px] text-purple-200/85">
                {t(lang, 'ឈ្មោះពេញ:', 'Complete Username:')}{' '}
                <strong data-testid="create-player-preview" className="font-mono text-emerald-300">
                  {inheritedPrefix}
                  {newPlayerSuffix.trim()}
                </strong>
              </div>
            </div>
            <div>
              <label className="block text-xs font-bold text-purple-200 mb-1">
                {t(lang, 'ឈ្មោះហៅក្រៅ (Nickname)', 'Nickname (Optional)')}
              </label>
              <input
                type="text"
                data-testid="create-player-nickname"
                value={newPlayerNickname}
                onChange={(e) => setNewPlayerNickname(e.target.value)}
                placeholder={t(lang, 'ឧ. Sokha VIP', 'e.g. Sokha VIP')}
                className="w-full px-3 py-2 rounded-xl bg-[#1c1545] border border-purple-500/35 text-xs text-white"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-purple-200 mb-1">Password</label>
              <div className="relative">
                <input
                  type={showCreatePass ? 'text' : 'password'}
                  data-testid="create-player-password"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  placeholder="Min 6 characters"
                  className="w-full pl-3 pr-9 py-2 rounded-xl bg-[#1c1545] border border-purple-500/35 text-xs text-white"
                />
                <button
                  type="button"
                  onClick={() => setShowCreatePass((v) => !v)}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-purple-300 cursor-pointer"
                >
                  {showCreatePass ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                </button>
              </div>
            </div>
            <div>
              <label className="block text-xs font-bold text-purple-200 mb-1">Confirm Password</label>
              <input
                type={showCreatePass ? 'text' : 'password'}
                data-testid="create-player-confirm"
                value={newConfirmPassword}
                onChange={(e) => setNewConfirmPassword(e.target.value)}
                placeholder="Re-enter password"
                className="w-full px-3 py-2 rounded-xl bg-[#1c1545] border border-purple-500/35 text-xs text-white"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-purple-200 mb-1">Account Status</label>
              <select
                value={newStatus}
                onChange={(e) => setNewStatus(e.target.value as 'active' | 'disabled')}
                className="w-full px-3 py-2 rounded-xl bg-[#1c1545] border border-purple-500/35 text-xs text-white"
              >
                <option value="active">Active</option>
                <option value="disabled">Disabled</option>
              </select>
            </div>

            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setShowCreatePlayer(false)}
                className="px-4 py-2 rounded-xl bg-purple-900/50 text-xs font-bold text-purple-200 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                data-testid="create-player-submit"
                disabled={creatingPlayer}
                className="px-4 py-2 rounded-xl bg-gradient-to-r from-amber-500 to-amber-600 text-[#120b2e] text-xs font-black cursor-pointer disabled:opacity-60"
              >
                {creatingPlayer ? 'Creating...' : 'Create Player'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Reset Player Password Modal */}
      {resetTarget && (
        <div className="fixed inset-0 z-50 bg-black/70 flex items-center justify-center p-4">
          <form
            onSubmit={handleResetPasswordSubmit}
            className="w-full max-w-sm rounded-2xl bg-[#140f33] border border-amber-400/40 p-5 space-y-3"
          >
            <h3 className="text-sm font-black text-amber-300">
              Reset Password: {resetTarget.username}
            </h3>
            <input
              type="password"
              value={resetPass}
              onChange={(e) => setResetPass(e.target.value)}
              placeholder="New password (min 6 chars)"
              className="w-full px-3 py-2 rounded-xl bg-[#1c1545] border border-purple-500/35 text-xs text-white"
            />
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setResetTarget(null)}
                className="px-3 py-1.5 rounded-xl bg-purple-900/50 text-xs cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={resettingPass}
                className="px-3 py-1.5 rounded-xl bg-amber-500 text-slate-950 text-xs font-black cursor-pointer"
              >
                Save
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Create Master 2 Modal (Master 1 Only) */}
      {showRequestM2 && isMaster1 && (
        <div className="fixed inset-0 z-50 bg-black/70 flex items-center justify-center p-4">
          <form
            onSubmit={handleRequestM2Submit}
            className="w-full max-w-md rounded-2xl bg-[#140f33] border border-amber-400/40 p-6 space-y-3.5 shadow-2xl"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-base font-black text-amber-300">
                {t(lang, '+ បង្កើតគណនី Master 2', '+ Create Master 2')}
              </h3>
              <button
                type="button"
                onClick={() => setShowRequestM2(false)}
                className="text-purple-300 hover:text-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {createM2Err && (
              <div className="rounded-xl bg-rose-500/15 border border-rose-400/40 p-3 text-xs text-rose-200">
                {createM2Err}
              </div>
            )}

            <div className="rounded-xl bg-[#1a1340] border border-purple-500/25 p-3 space-y-2.5">
              <div className="text-[11px] font-black text-amber-300 uppercase tracking-wider">
                USERNAME
              </div>
              <div>
                <label className="block text-[11px] text-purple-200 mb-1">
                  {t(lang, 'បុព្វបទគណនី (Read-Only Prefix)', 'Username Prefix (Read-Only)')}
                </label>
                <input
                  type="text"
                  readOnly
                  value={inheritedPrefix}
                  data-testid="create-master2-prefix"
                  className="w-full px-3 py-2 rounded-xl bg-[#0e0a26] border border-purple-500/25 text-xs font-mono text-amber-300 font-bold"
                />
              </div>
              <div>
                <label className="block text-[11px] text-purple-200 mb-1">
                  {t(lang, 'ផ្នែកខាងក្រោយ (Editable Suffix)', 'New Username Suffix')}
                </label>
                <input
                  type="text"
                  data-testid="create-master2-suffix"
                  value={reqM2Suffix}
                  onChange={(e) => setReqM2Suffix(e.target.value)}
                  placeholder="e.g. Aa01"
                  required
                  className="w-full px-3 py-2 rounded-xl bg-[#1c1545] border border-purple-500/35 text-xs text-white"
                />
                <div className="mt-1 text-[11px] text-purple-200">
                  {t(lang, 'ឈ្មោះពេញ:', 'Complete Username Preview:')}{' '}
                  <strong data-testid="create-master2-preview" className="font-mono text-emerald-300">
                    {inheritedPrefix}
                    {reqM2Suffix.trim()}
                  </strong>
                </div>
              </div>
              <div>
                <label className="block text-[11px] text-purple-200 mb-1">
                  {t(lang, 'ឈ្មោះហៅក្រៅ (Nickname)', 'Nickname (Optional)')}
                </label>
                <input
                  type="text"
                  data-testid="create-master2-nickname"
                  value={reqM2Nickname}
                  onChange={(e) => setReqM2Nickname(e.target.value)}
                  placeholder={t(lang, 'ឧ. Branch B Team', 'e.g. Branch B Team')}
                  className="w-full px-3 py-2 rounded-xl bg-[#1c1545] border border-purple-500/35 text-xs text-white"
                />
              </div>
            </div>

            <div className="rounded-xl bg-[#1a1340] border border-purple-500/25 p-3 space-y-2.5">
              <div className="text-[11px] font-black text-amber-300 uppercase tracking-wider">
                PASSWORD &amp; CONFIRM PASSWORD
              </div>
              <div>
                <label className="block text-[11px] text-purple-200 mb-1">Password</label>
                <div className="relative">
                  <input
                    type={showReqM2Pass ? 'text' : 'password'}
                    data-testid="create-master2-password"
                    value={reqM2Pass}
                    onChange={(e) => setReqM2Pass(e.target.value)}
                    placeholder="Min 6 characters"
                    required
                    className="w-full pl-3 pr-9 py-2 rounded-xl bg-[#1c1545] border border-purple-500/35 text-xs text-white"
                  />
                  <button
                    type="button"
                    data-testid="toggle-master2-password"
                    onClick={() => setShowReqM2Pass((v) => !v)}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-purple-300 cursor-pointer"
                  >
                    {showReqM2Pass ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                  </button>
                </div>
              </div>
              <div>
                <label className="block text-[11px] text-purple-200 mb-1">Confirm Password</label>
                <input
                  type={showReqM2Pass ? 'text' : 'password'}
                  data-testid="create-master2-confirm"
                  value={reqM2ConfirmPass}
                  onChange={(e) => setReqM2ConfirmPass(e.target.value)}
                  placeholder="Re-enter password"
                  required
                  className="w-full px-3 py-2 rounded-xl bg-[#1c1545] border border-purple-500/35 text-xs text-white"
                />
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-1">
              <button
                type="button"
                onClick={() => setShowRequestM2(false)}
                className="px-4 py-2 rounded-xl bg-purple-900/50 text-xs font-bold cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                data-testid="create-master2-submit"
                disabled={submittingM2Req}
                className="px-4 py-2 rounded-xl bg-gradient-to-r from-amber-500 to-amber-600 text-slate-950 text-xs font-black cursor-pointer disabled:opacity-60"
              >
                {submittingM2Req ? 'Creating...' : 'Create Master 2'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* One-Time Created Account Credential Reveal Modal */}
      {createdCredentialModal && (
        <div className="fixed inset-0 z-50 bg-black/75 flex items-center justify-center p-4">
          <div className="w-full max-w-md rounded-2xl bg-[#140f33] border border-emerald-400/45 p-6 space-y-4 shadow-2xl">
            <div className="flex items-center gap-2 text-emerald-300 font-black text-base">
              <CheckCircle2 className="w-5 h-5" />
              <span>Account Created ({createdCredentialModal.roleLabel})</span>
            </div>
            <p className="text-xs text-purple-200/90">{createdCredentialModal.statusNote}</p>
            <div className="rounded-xl bg-[#1a1340] border border-purple-500/30 p-3.5 space-y-2 text-xs">
              <div className="flex items-center justify-between">
                <span className="text-purple-300">Username:</span>
                <div className="flex items-center gap-2">
                  <strong className="font-mono text-amber-300" data-testid="created-cred-username">
                    {createdCredentialModal.username}
                  </strong>
                  <button
                    type="button"
                    onClick={() => navigator.clipboard?.writeText(createdCredentialModal.username)}
                    className="p-1 rounded bg-purple-800/70 hover:bg-purple-700 cursor-pointer"
                    title="Copy Username"
                  >
                    <Copy className="w-3 h-3" />
                  </button>
                </div>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-purple-300">Initial Password (Shown Once):</span>
                <div className="flex items-center gap-2">
                  <strong className="font-mono text-white" data-testid="created-cred-password">
                    {createdCredentialModal.password}
                  </strong>
                  <button
                    type="button"
                    onClick={() => navigator.clipboard?.writeText(createdCredentialModal.password)}
                    className="p-1 rounded bg-purple-800/70 hover:bg-purple-700 cursor-pointer"
                    title="Copy Password"
                  >
                    <Copy className="w-3 h-3" />
                  </button>
                </div>
              </div>
            </div>
            <button
              type="button"
              data-testid="close-created-cred-modal"
              onClick={() => setCreatedCredentialModal(null)}
              className="w-full py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-black cursor-pointer"
            >
              Done (Clear Password from Screen)
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
