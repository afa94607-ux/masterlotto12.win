import type { Language, MasterNavTab } from '../types';

export const NAV_LABELS: Record<MasterNavTab, { km: string; en: string }> = {
  dashboard: { km: 'ផ្ទាំងគ្រប់គ្រង', en: 'Dashboard' },
  wallet: { km: 'កាបូបលុយរបស់ខ្ញុំ', en: 'My Wallet' },
  players: { km: 'អ្នកលេងរបស់ខ្ញុំ', en: 'My Players' },
  master2: { km: 'គ្រប់គ្រង Master 2', en: 'Master 2 Management' },
  deposits: { km: 'ដាក់ប្រាក់', en: 'Deposits' },
  withdrawals: { km: 'ដកប្រាក់', en: 'Withdrawals' },
  bets: { km: 'កំណត់ត្រាភ្នាល់', en: 'Betting Records' },
  results: { km: 'ប្រវត្តិលទ្ធផល', en: 'Result History' },
  reports: { km: 'របាយការណ៍ និងវិភាគ', en: 'Reports & Analytics' },
  activity: { km: 'សកម្មភាពគណនី', en: 'Account Activity' },
  profile: { km: 'ប្រវត្តិរូបរបស់ខ្ញុំ', en: 'My Profile' },
};

export function t(lang: Language, km: string, en: string): string {
  return lang === 'km' ? km : en;
}
