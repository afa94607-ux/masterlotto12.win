import type { MasterAccount, MasterDashboardDataset } from '../types';

const rawApiBase = (
  import.meta.env.VITE_API_BASE_URL ||
  (import.meta.env.PROD ? 'https://lottery12kh-api.afa94607.workers.dev' : '')
)
  .trim()
  .replace(/\/+$/, '');
const TOKEN_KEY = 'lottery12kh_master_token';

export function apiUrl(path: string): string {
  const normalizedPath = path.startsWith('/') ? path : `/${path}`;
  if (!rawApiBase) {
    return normalizedPath;
  }
  return `${rawApiBase}${normalizedPath}`;
}

export function getMasterToken(): string | null {
  try {
    return sessionStorage.getItem(TOKEN_KEY);
  } catch {
    return null;
  }
}

export function setMasterToken(token: string | null): void {
  try {
    if (token) {
      sessionStorage.setItem(TOKEN_KEY, token);
    } else {
      sessionStorage.removeItem(TOKEN_KEY);
    }
  } catch {
    // ignore storage errors
  }
}

export function buildMasterAuthHeaders(includeJson = false): Record<string, string> {
  const headers: Record<string, string> = {};
  if (includeJson) {
    headers['Content-Type'] = 'application/json';
  }
  const token = getMasterToken();
  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
    headers['X-Master-Token'] = token;
  }
  return headers;
}

export async function parseJsonSafe<T = unknown>(res: Response): Promise<T | null> {
  try {
    const text = await res.text();
    if (!text) return null;
    return JSON.parse(text) as T;
  } catch {
    return null;
  }
}

export interface MasterLoginResult {
  ok: boolean;
  master?: MasterAccount;
  token?: string;
  errorKm: string;
  errorEn: string;
}

export async function authenticateMaster(
  username: string,
  password: string
): Promise<MasterLoginResult> {
  try {
    const res = await fetch(apiUrl('/api/auth/master/login'), {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'include',
      body: JSON.stringify({ username: username.trim(), password }),
    });

    const data = await parseJsonSafe<{
      success?: boolean;
      token?: string;
      master?: MasterAccount;
      error?: string;
      errorEn?: string;
    }>(res);

    if (!data) {
      return {
        ok: false,
        errorKm: 'មិនអាចភ្ជាប់ទៅម៉ាស៊ីនមេ Lottery12KH បានទេ។ សូមព្យាយាមម្តងទៀត!',
        errorEn: 'Unable to reach Lottery12KH authentication server.',
      };
    }

    if (!res.ok || !data.success || !data.master || !data.token) {
      return {
        ok: false,
        errorKm: data.error || 'ឈ្មោះអ្នកប្រើប្រាស់ ឬពាក្យសម្ងាត់មិនត្រឹមត្រូវ ឬគណនីត្រូវបានផ្អាក!',
        errorEn: data.errorEn || 'Invalid credentials, disabled account, or unauthorized role.',
      };
    }

    if (data.master.role !== 'MASTER_1' && data.master.role !== 'MASTER_2') {
      return {
        ok: false,
        errorKm: 'គណនីនេះមិនមានសិទ្ធិចូលប្រើ Master Portal ទេ។',
        errorEn: 'Access denied: this account does not hold a MASTER_1 or MASTER_2 role.',
      };
    }

    if (data.master.status !== 'active') {
      return {
        ok: false,
        errorKm: 'គណនី Master នេះត្រូវបានផ្អាក។ សូមទាក់ទងអ្នកគ្រប់គ្រងប្រព័ន្ធ។',
        errorEn: 'This Master account is disabled. Please contact your Administrator.',
      };
    }

    setMasterToken(data.token);
    return {
      ok: true,
      master: data.master,
      token: data.token,
      errorKm: '',
      errorEn: '',
    };
  } catch {
    return {
      ok: false,
      errorKm: 'មិនអាចភ្ជាប់ទៅម៉ាស៊ីនមេបានទេ។ សូមពិនិត្យការតភ្ជាប់!',
      errorEn: 'Unable to connect to the authentication server.',
    };
  }
}

export async function restoreMasterSession(): Promise<MasterAccount | null> {
  const token = getMasterToken();
  if (!token) return null;
  try {
    const res = await fetch(apiUrl('/api/auth/master/session'), {
      headers: buildMasterAuthHeaders(false),
      credentials: 'include',
    });
    if (!res.ok) {
      setMasterToken(null);
      return null;
    }
    const data = await parseJsonSafe<{ authenticated?: boolean; master?: MasterAccount }>(res);
    if (
      !data?.authenticated ||
      !data.master ||
      data.master.status !== 'active' ||
      (data.master.role !== 'MASTER_1' && data.master.role !== 'MASTER_2')
    ) {
      setMasterToken(null);
      return null;
    }
    return data.master;
  } catch {
    return null;
  }
}

export async function logoutMasterSession(): Promise<void> {
  const token = getMasterToken();
  setMasterToken(null);
  if (!token) return;
  try {
    await fetch(apiUrl('/api/auth/master/logout'), {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}`, 'X-Master-Token': token },
      credentials: 'include',
    });
  } catch {
    // ignore
  }
}

export async function fetchMasterOverview(): Promise<{
  ok: boolean;
  unauthorized?: boolean;
  master?: MasterAccount;
  dataset?: MasterDashboardDataset;
}> {
  const res = await fetch(apiUrl('/api/master/overview'), {
    headers: buildMasterAuthHeaders(false),
    credentials: 'include',
  });
  if (res.status === 401 || res.status === 403) {
    return { ok: false, unauthorized: true };
  }
  const data = await parseJsonSafe<MasterDashboardDataset & { master?: MasterAccount }>(res);
  if (!res.ok || !data) {
    return { ok: false };
  }
  return {
    ok: true,
    master: data.master,
    dataset: {
      summary: data.summary,
      walletSummary: data.walletSummary || {
        balance: data.master?.balance || 0,
        fundsReceivedFromAdmin: 0,
        fundsReceived: 0,
        fundsTransferredToMaster2: 0,
        fundsTransferredToPlayers: 0,
        fundsReturned: 0,
      },
      walletLedger: data.walletLedger || [],
      players: data.players || [],
      subMaster2List: data.subMaster2List || [],
      masterRequests: data.masterRequests || [],
      transactions: data.transactions || [],
      bets: data.bets || [],
      activities: data.activities || [],
    },
  };
}

export async function createMasterPlayer(payload: {
  suffix?: string;
  username?: string;
  password: string;
  status: 'active' | 'disabled';
}): Promise<{ ok: boolean; error?: string; message?: string }> {
  const res = await fetch(apiUrl('/api/master/players'), {
    method: 'POST',
    headers: buildMasterAuthHeaders(true),
    credentials: 'include',
    body: JSON.stringify(payload),
  });
  const data = await parseJsonSafe<{ success?: boolean; error?: string; message?: string }>(res);
  if (!res.ok || !data?.success) {
    return { ok: false, error: data?.error || 'Failed to create player account.' };
  }
  return { ok: true, message: data.message };
}

export async function updateMasterPlayerStatus(
  playerId: string,
  status: 'active' | 'disabled'
): Promise<{ ok: boolean; error?: string }> {
  const res = await fetch(apiUrl(`/api/master/players/${encodeURIComponent(playerId)}/status`), {
    method: 'POST',
    headers: buildMasterAuthHeaders(true),
    credentials: 'include',
    body: JSON.stringify({ status }),
  });
  const data = await parseJsonSafe<{ success?: boolean; error?: string }>(res);
  return res.ok && data?.success ? { ok: true } : { ok: false, error: data?.error || 'Failed to update status.' };
}

export async function resetMasterPlayerPassword(
  playerId: string,
  password: string
): Promise<{ ok: boolean; error?: string }> {
  const res = await fetch(apiUrl(`/api/master/players/${encodeURIComponent(playerId)}/password`), {
    method: 'POST',
    headers: buildMasterAuthHeaders(true),
    credentials: 'include',
    body: JSON.stringify({ password }),
  });
  const data = await parseJsonSafe<{ success?: boolean; error?: string }>(res);
  return res.ok && data?.success ? { ok: true } : { ok: false, error: data?.error || 'Failed to reset password.' };
}

export async function createMaster2Direct(payload: {
  suffix: string;
  displayName: string;
  password: string;
  note?: string;
}): Promise<{
  ok: boolean;
  mode?: 'created_active' | 'pending_approval';
  username?: string;
  message?: string;
  error?: string;
}> {
  const res = await fetch(apiUrl('/api/master/master2'), {
    method: 'POST',
    headers: buildMasterAuthHeaders(true),
    credentials: 'include',
    body: JSON.stringify(payload),
  });
  const data = await parseJsonSafe<{
    success?: boolean;
    mode?: 'created_active' | 'pending_approval';
    master?: { username?: string };
    targetUsername?: string;
    message?: string;
    error?: string;
  }>(res);
  if (!res.ok || !data?.success) {
    return { ok: false, error: data?.error || 'Failed to create Master 2 account.' };
  }
  return {
    ok: true,
    mode: data.mode,
    username: data.master?.username || data.targetUsername,
    message: data.message,
  };
}

export async function submitMasterWalletTransfer(payload: {
  targetType: 'player' | 'master2';
  targetId: string;
  direction: 'deposit' | 'withdraw';
  amount: number;
  referenceId: string;
  note?: string;
}): Promise<{ ok: boolean; error?: string; masterBalance?: number; targetBalance?: number }> {
  const res = await fetch(apiUrl('/api/master/wallet/transfer'), {
    method: 'POST',
    headers: buildMasterAuthHeaders(true),
    credentials: 'include',
    body: JSON.stringify(payload),
  });
  const data = await parseJsonSafe<{
    success?: boolean;
    error?: string;
    masterBalance?: number;
    targetBalance?: number;
  }>(res);
  return res.ok && data?.success
    ? { ok: true, masterBalance: data.masterBalance, targetBalance: data.targetBalance }
    : { ok: false, error: data?.error || 'Wallet transfer failed.' };
}

export async function submitMasterTransaction(payload: {
  playerId: string;
  type: 'deposit' | 'withdrawal';
  amount: number;
  method: string;
  referenceId: string;
  note?: string;
}): Promise<{ ok: boolean; error?: string; newBalance?: number }> {
  const res = await fetch(apiUrl('/api/master/transactions'), {
    method: 'POST',
    headers: buildMasterAuthHeaders(true),
    credentials: 'include',
    body: JSON.stringify(payload),
  });
  const data = await parseJsonSafe<{ success?: boolean; error?: string; newBalance?: number }>(res);
  return res.ok && data?.success
    ? { ok: true, newBalance: data.newBalance }
    : { ok: false, error: data?.error || 'Transaction failed.' };
}
