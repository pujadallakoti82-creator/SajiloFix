import { useState, type FormEvent } from 'react';
import { ApiError, apiRequest } from '../lib/api';
import type { User } from '../types';

interface ProfilePageProps {
  user: User;
  onUserUpdated: (user: User) => void;
}

export function ProfilePage({ user, onUserUpdated }: ProfilePageProps) {
  const [fullName, setFullName] = useState(user.fullName);
  const [phone, setPhone] = useState(user.phone);
  const [address, setAddress] = useState(user.address);
  const [profileMsg, setProfileMsg] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);
  const [savingProfile, setSavingProfile] = useState(false);

  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [pwMsg, setPwMsg] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);
  const [savingPw, setSavingPw] = useState(false);

  async function saveProfile(e: FormEvent) {
    e.preventDefault();
    setProfileMsg(null);
    setSavingProfile(true);
    try {
      const res = await apiRequest<{ user: User; message: string }>('/api/auth/profile', {
        method: 'PUT',
        body: { fullName: fullName.trim(), phone: phone.trim(), address: address.trim() },
      });
      onUserUpdated(res.user);
      setProfileMsg({ type: 'ok', text: res.message });
    } catch (err) {
      setProfileMsg({
        type: 'err',
        text: err instanceof ApiError ? err.message : 'Unable to update profile.',
      });
    } finally {
      setSavingProfile(false);
    }
  }

  async function savePassword(e: FormEvent) {
    e.preventDefault();
    setPwMsg(null);
    if (newPassword !== confirmPassword) {
      setPwMsg({ type: 'err', text: 'New passwords do not match.' });
      return;
    }
    setSavingPw(true);
    try {
      const res = await apiRequest<{ message: string }>('/api/auth/password', {
        method: 'PUT',
        body: { currentPassword, newPassword, confirmPassword },
      });
      setPwMsg({ type: 'ok', text: res.message });
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
    } catch (err) {
      setPwMsg({
        type: 'err',
        text: err instanceof ApiError ? err.message : 'Unable to change password.',
      });
    } finally {
      setSavingPw(false);
    }
  }

  return (
    <div className="max-w-3xl space-y-8">
      <div>
        <h2 className="text-2xl font-bold text-[#173B57] tracking-tight">Profile & Security</h2>
        <p className="mt-1 text-sm text-[#475569]">
          {user.username} · {user.email} · {user.role.charAt(0).toUpperCase() + user.role.slice(1)}
        </p>
      </div>

      <form
        onSubmit={saveProfile}
        className="bg-white border border-[#E2E8F0] rounded-xl p-6 space-y-5"
      >
        <h3 className="text-base font-semibold text-[#173B57]">Edit Profile Information</h3>
        {profileMsg && (
          <div
            className={`rounded-lg px-4 py-3 text-sm border ${
              profileMsg.type === 'ok'
                ? 'bg-[#F0FDF4] border-[#86EFAC] text-[#166534]'
                : 'bg-[#FEF2F2] border-[#FCA5A5] text-[#991B1B]'
            }`}
          >
            {profileMsg.text}
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
          <div>
            <label htmlFor="pf-name" className="block text-sm font-medium text-[#0F172A] mb-1.5">
              Full name
            </label>
            <input
              id="pf-name"
              type="text"
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              className="w-full px-3.5 py-2.5 text-sm border border-[#CBD5E1] rounded-lg"
            />
          </div>
          <div>
            <label htmlFor="pf-phone" className="block text-sm font-medium text-[#0F172A] mb-1.5">
              Phone number
            </label>
            <input
              id="pf-phone"
              type="tel"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              className="w-full px-3.5 py-2.5 text-sm border border-[#CBD5E1] rounded-lg"
            />
          </div>
        </div>

        <div>
          <label htmlFor="pf-addr" className="block text-sm font-medium text-[#0F172A] mb-1.5">
            Address or community
          </label>
          <input
            id="pf-addr"
            type="text"
            value={address}
            onChange={(e) => setAddress(e.target.value)}
            className="w-full px-3.5 py-2.5 text-sm border border-[#CBD5E1] rounded-lg"
          />
        </div>

        <button
          type="submit"
          disabled={savingProfile}
          className="px-5 py-2.5 text-sm font-semibold text-white bg-[#173B57] hover:bg-[#102B40] rounded-lg disabled:opacity-60 cursor-pointer"
        >
          {savingProfile ? 'Saving...' : 'Save Profile'}
        </button>
      </form>

      <form
        onSubmit={savePassword}
        className="bg-white border border-[#E2E8F0] rounded-xl p-6 space-y-5"
      >
        <h3 className="text-base font-semibold text-[#173B57]">Change Password</h3>
        {pwMsg && (
          <div
            className={`rounded-lg px-4 py-3 text-sm border ${
              pwMsg.type === 'ok'
                ? 'bg-[#F0FDF4] border-[#86EFAC] text-[#166534]'
                : 'bg-[#FEF2F2] border-[#FCA5A5] text-[#991B1B]'
            }`}
          >
            {pwMsg.text}
          </div>
        )}

        <div>
          <label htmlFor="pw-cur" className="block text-sm font-medium text-[#0F172A] mb-1.5">
            Current password
          </label>
          <input
            id="pw-cur"
            type="password"
            value={currentPassword}
            onChange={(e) => setCurrentPassword(e.target.value)}
            className="w-full px-3.5 py-2.5 text-sm border border-[#CBD5E1] rounded-lg"
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
          <div>
            <label htmlFor="pw-new" className="block text-sm font-medium text-[#0F172A] mb-1.5">
              New password
            </label>
            <input
              id="pw-new"
              type="password"
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              placeholder="8+ chars, A-Z, a-z, 0-9"
              className="w-full px-3.5 py-2.5 text-sm border border-[#CBD5E1] rounded-lg"
            />
          </div>
          <div>
            <label htmlFor="pw-con" className="block text-sm font-medium text-[#0F172A] mb-1.5">
              Confirm new password
            </label>
            <input
              id="pw-con"
              type="password"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              className="w-full px-3.5 py-2.5 text-sm border border-[#CBD5E1] rounded-lg"
            />
          </div>
        </div>

        <button
          type="submit"
          disabled={savingPw}
          className="px-5 py-2.5 text-sm font-semibold text-white bg-[#159A91] hover:bg-[#107C75] rounded-lg disabled:opacity-60 cursor-pointer"
        >
          {savingPw ? 'Updating...' : 'Update Password'}
        </button>
      </form>
    </div>
  );
}
