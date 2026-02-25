import { useState, useEffect, type FormEvent } from 'react';
import { useTranslation } from 'react-i18next';
import api from '../services/api.js';
import { UserRole } from '@jukebox/shared';
import type { User } from '@jukebox/shared';
import toast from 'react-hot-toast';

const ROLE_COLORS: Record<string, string> = {
  ADMIN: 'bg-red-500/20 text-red-400',
  EMPLOYEE: 'bg-blue-500/20 text-blue-400',
  BAR_OWNER: 'bg-green-500/20 text-green-400',
  CUSTOMER: 'bg-white/10 text-gray-400',
  AFFILIATE: 'bg-purple-500/20 text-purple-400',
};

export default function UsersPage() {
  const { t, i18n } = useTranslation();

  const ROLE_LABELS: Record<string, string> = {
    ADMIN: t('role.admin'),
    EMPLOYEE: t('role.employee'),
    BAR_OWNER: t('role.barOwner'),
    CUSTOMER: t('role.customer'),
    AFFILIATE: t('role.affiliate'),
  };

  const [users, setUsers] = useState<User[]>([]);
  const [loading, setLoading] = useState(true);
  const [roleFilter, setRoleFilter] = useState('');
  const [showCreateForm, setShowCreateForm] = useState(false);

  // Create staff form
  const [newName, setNewName] = useState('');
  const [newEmail, setNewEmail] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [newRole, setNewRole] = useState<string>(UserRole.EMPLOYEE);
  const [creating, setCreating] = useState(false);

  useEffect(() => {
    async function fetchUsers() {
      setLoading(true);
      try {
        const params: Record<string, string> = { perPage: '200' };
        if (roleFilter) params.role = roleFilter;
        const { data } = await api.get('/users', { params });
        setUsers(data.data || []);
      } catch {
        toast.error(t('users.loadError'));
      } finally {
        setLoading(false);
      }
    }

    fetchUsers();
  }, [roleFilter]);

  async function handleCreateStaff(e: FormEvent) {
    e.preventDefault();
    setCreating(true);
    try {
      const { data } = await api.post('/users/create-staff', {
        name: newName,
        email: newEmail,
        password: newPassword,
        role: newRole,
      });
      toast.success(t('users.createSuccess'));
      setUsers((prev) => [data.data, ...prev]);
      setShowCreateForm(false);
      setNewName('');
      setNewEmail('');
      setNewPassword('');
      setNewRole(UserRole.EMPLOYEE);
    } catch (err: any) {
      toast.error(err.response?.data?.error || t('users.createError'));
    } finally {
      setCreating(false);
    }
  }

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-bold text-white">{t('users.title')}</h1>
        <div className="flex items-center gap-3">
          <select
            value={roleFilter}
            onChange={(e) => setRoleFilter(e.target.value)}
            className="input-admin"
          >
            <option value="">{t('users.allRoles')}</option>
            <option value="ADMIN">{t('role.admin')}</option>
            <option value="EMPLOYEE">{t('role.employee')}</option>
            <option value="BAR_OWNER">{t('role.barOwner')}</option>
            <option value="CUSTOMER">{t('role.customer')}</option>
            <option value="AFFILIATE">{t('role.affiliate')}</option>
          </select>
          <button
            onClick={() => setShowCreateForm(!showCreateForm)}
            className="btn-admin"
          >
            {showCreateForm ? t('common.cancel') : t('users.newEmployee')}
          </button>
        </div>
      </div>

      {/* Create Staff Form */}
      {showCreateForm && (
        <div className="glass-card p-6 mb-6">
          <h3 className="text-lg font-semibold text-white mb-4">{t('users.createTitle')}</h3>
          <form onSubmit={handleCreateStaff} className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-300 mb-1">{t('common.name')}</label>
              <input
                type="text"
                value={newName}
                onChange={(e) => setNewName(e.target.value)}
                required
                className="input-admin w-full"
                placeholder={t('users.namePlaceholder')}
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-300 mb-1">{t('auth.email')}</label>
              <input
                type="email"
                value={newEmail}
                onChange={(e) => setNewEmail(e.target.value)}
                required
                className="input-admin w-full"
                placeholder={t('users.emailPlaceholder')}
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-300 mb-1">{t('auth.password')}</label>
              <input
                type="password"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                required
                minLength={6}
                className="input-admin w-full"
                placeholder={t('users.passwordPlaceholder')}
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-300 mb-1">{t('users.role')}</label>
              <select
                value={newRole}
                onChange={(e) => setNewRole(e.target.value)}
                className="input-admin w-full"
              >
                <option value={UserRole.EMPLOYEE}>{t('role.employee')}</option>
                <option value={UserRole.BAR_OWNER}>{t('role.barOwner')}</option>
              </select>
            </div>
            <div className="md:col-span-2">
              <button
                type="submit"
                disabled={creating}
                className="btn-admin disabled:opacity-50"
              >
                {creating ? t('users.creating') : t('users.createSubmit')}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Users Table */}
      {loading ? (
        <div className="animate-pulse space-y-3">
          {[...Array(5)].map((_, i) => (
            <div key={i} className="glass-card p-4 h-16" />
          ))}
        </div>
      ) : (
        <div className="glass-card overflow-hidden">
          <table className="w-full">
            <thead className="bg-white/5 border-b border-white/10">
              <tr>
                <th className="text-left px-4 py-3 text-sm font-medium text-gray-400">{t('users.colName')}</th>
                <th className="text-left px-4 py-3 text-sm font-medium text-gray-400">{t('users.colEmail')}</th>
                <th className="text-left px-4 py-3 text-sm font-medium text-gray-400">{t('users.colRole')}</th>
                <th className="text-left px-4 py-3 text-sm font-medium text-gray-400">{t('users.colStatus')}</th>
                <th className="text-left px-4 py-3 text-sm font-medium text-gray-400">{t('users.colCreatedAt')}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/5">
              {users.map((user) => (
                <tr key={user.id} className="hover:bg-white/5 transition-colors">
                  <td className="px-4 py-3 text-sm font-medium text-white">{user.name}</td>
                  <td className="px-4 py-3 text-sm text-gray-400">{user.email}</td>
                  <td className="px-4 py-3">
                    <span
                      className={`px-2 py-1 rounded-full text-xs font-medium ${
                        ROLE_COLORS[user.role] || 'bg-white/10 text-gray-400'
                      }`}
                    >
                      {ROLE_LABELS[user.role] || user.role}
                    </span>
                  </td>
                  <td className="px-4 py-3">
                    <span
                      className={`px-2 py-1 rounded-full text-xs font-medium ${
                        user.isActive
                          ? 'bg-green-500/20 text-green-400'
                          : 'bg-white/10 text-gray-500'
                      }`}
                    >
                      {user.isActive ? t('common.active') : t('common.inactive')}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-sm text-gray-400">
                    {new Date(user.createdAt).toLocaleDateString(i18n.language === 'pt' ? 'pt-BR' : 'en-US')}
                  </td>
                </tr>
              ))}
              {users.length === 0 && (
                <tr>
                  <td colSpan={5} className="text-center py-8 text-gray-400">
                    {t('users.emptyState')}
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
