import { Cloud, LogIn, LogOut, Pencil, UploadCloud } from 'lucide-react';
import { useState } from 'react';
import type { User } from '../lib/firebase';
import type { CreatorProfile } from '../types/artwork';

interface AboutCreatorSectionProps {
  profile: CreatorProfile;
  user: User | null;
  authLoading: boolean;
  cloudArtworkCount: number;
  localArtworkCount: number;
  cloudEntryCount: number;
  localEntryCount: number;
  syncBusy: boolean;
  syncMessage: string | null;
  onSignIn: () => void;
  onSignOut: () => void;
  onSaveProfile: (next: Omit<CreatorProfile, 'updatedAt'>) => Promise<void>;
  onSeedCloudShowcase: () => Promise<void>;
}

export function AboutCreatorSection({
  profile,
  user,
  authLoading,
  cloudArtworkCount,
  localArtworkCount,
  cloudEntryCount,
  localEntryCount,
  syncBusy,
  syncMessage,
  onSignIn,
  onSignOut,
  onSaveProfile,
  onSeedCloudShowcase,
}: AboutCreatorSectionProps) {
  const [editingBio, setEditingBio] = useState(false);
  const [savingBio, setSavingBio] = useState(false);
  const [draftName, setDraftName] = useState(profile.displayName);
  const [draftTagline, setDraftTagline] = useState(profile.tagline);
  const [draftBio, setDraftBio] = useState(profile.bio);
  const [draftSpecialty, setDraftSpecialty] = useState(profile.specialty);
  const [draftLocation, setDraftLocation] = useState(profile.location);

  const openEditor = () => {
    setDraftName(profile.displayName);
    setDraftTagline(profile.tagline);
    setDraftBio(profile.bio);
    setDraftSpecialty(profile.specialty);
    setDraftLocation(profile.location);
    setEditingBio(true);
  };

  const handleSaveBio = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !draftName.trim()) return;
    setSavingBio(true);
    try {
      await onSaveProfile({
        uid: user.uid,
        displayName: draftName.trim(),
        tagline: draftTagline.trim(),
        bio: draftBio.trim(),
        specialty: draftSpecialty.trim(),
        location: draftLocation.trim(),
        website: profile.website,
      });
      setEditingBio(false);
    } finally {
      setSavingBio(false);
    }
  };

  return (
    <section id="about" className="border-t border-[#E4E6EB] bg-[#FAFAFB] py-16 lg:py-24">
      <div className="max-w-[1360px] mx-auto px-5 sm:px-8 grid grid-cols-1 lg:grid-cols-12 gap-12 items-start">
        {/* Left: Creator Monograph Biography */}
        <div className="lg:col-span-7">
          <div className="flex items-center justify-between gap-4">
            <p className="text-xs font-medium text-[#6B7280]">Creator Monograph · 关于创作者</p>
            {user && !editingBio && (
              <button
                type="button"
                onClick={openEditor}
                className="inline-flex items-center gap-1.5 text-xs font-medium text-[#2563EB] hover:text-[#1D4ED8] cursor-pointer"
              >
                <Pencil className="w-3.5 h-3.5" aria-hidden="true" />
                <span>编辑个人简介</span>
              </button>
            )}
          </div>

          {editingBio ? (
            <form onSubmit={handleSaveBio} className="mt-5 space-y-4 bg-white border border-[#E4E6EB] rounded-2xl p-6">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="creator-name" className="block text-xs font-medium text-[#374151] mb-1.5">
                    创作者署名
                  </label>
                  <input
                    id="creator-name"
                    type="text"
                    required
                    maxLength={80}
                    value={draftName}
                    onChange={(e) => setDraftName(e.target.value)}
                    className="w-full px-3 py-2 text-sm border border-[#E4E6EB] rounded-lg focus:outline-none focus:border-[#2563EB]"
                  />
                </div>
                <div>
                  <label htmlFor="creator-location" className="block text-xs font-medium text-[#374151] mb-1.5">
                    常驻城市
                  </label>
                  <input
                    id="creator-location"
                    type="text"
                    maxLength={80}
                    value={draftLocation}
                    onChange={(e) => setDraftLocation(e.target.value)}
                    className="w-full px-3 py-2 text-sm border border-[#E4E6EB] rounded-lg focus:outline-none focus:border-[#2563EB]"
                  />
                </div>
              </div>
              <div>
                <label htmlFor="creator-tagline" className="block text-xs font-medium text-[#374151] mb-1.5">
                  身份副标题
                </label>
                <input
                  id="creator-tagline"
                  type="text"
                  maxLength={160}
                  value={draftTagline}
                  onChange={(e) => setDraftTagline(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-[#E4E6EB] rounded-lg focus:outline-none focus:border-[#2563EB]"
                />
              </div>
              <div>
                <label htmlFor="creator-specialty" className="block text-xs font-medium text-[#374151] mb-1.5">
                  主要方向与工具
                </label>
                <input
                  id="creator-specialty"
                  type="text"
                  maxLength={160}
                  value={draftSpecialty}
                  onChange={(e) => setDraftSpecialty(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-[#E4E6EB] rounded-lg focus:outline-none focus:border-[#2563EB]"
                />
              </div>
              <div>
                <label htmlFor="creator-bio" className="block text-xs font-medium text-[#374151] mb-1.5">
                  策展声明与简介
                </label>
                <textarea
                  id="creator-bio"
                  rows={4}
                  maxLength={1000}
                  value={draftBio}
                  onChange={(e) => setDraftBio(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-[#E4E6EB] rounded-lg focus:outline-none focus:border-[#2563EB]"
                />
              </div>
              <div className="flex items-center gap-3 pt-2">
                <button
                  type="submit"
                  disabled={savingBio}
                  className="px-4 py-2 text-xs font-medium text-white bg-[#111318] hover:bg-[#2563EB] rounded-lg transition-colors cursor-pointer disabled:opacity-50"
                >
                  {savingBio ? '正在保存...' : '保存到云端'}
                </button>
                <button
                  type="button"
                  onClick={() => setEditingBio(false)}
                  className="px-4 py-2 text-xs font-medium text-[#525866] hover:text-[#111318] cursor-pointer"
                >
                  取消
                </button>
              </div>
            </form>
          ) : (
            <>
              <h2 className="mt-2 font-display text-2xl sm:text-3xl font-semibold tracking-tight text-[#111318]">
                {profile.displayName}
              </h2>
              <p className="mt-2 text-sm text-[#525866]">
                {profile.tagline} <span aria-hidden="true">·</span> {profile.location}
              </p>
              <p className="mt-5 text-[15px] text-[#374151] leading-relaxed max-w-[64ch]">
                {profile.bio}
              </p>
              <div className="mt-6 pt-6 border-t border-[#E4E6EB]">
                <p className="text-xs text-[#6B7280]">常用创作管线</p>
                <p className="mt-1.5 text-sm text-[#111318]">{profile.specialty}</p>
              </div>
            </>
          )}
        </div>

        {/* Right: Firebase Cloud Sync & Creator Account Panel */}
        <div id="cloud-sync" className="lg:col-span-5 bg-white border border-[#E4E6EB] rounded-2xl p-6 sm:p-8">
          <div className="flex items-center gap-2.5 text-[#111318]">
            <Cloud className="w-5 h-5 text-[#2563EB] shrink-0" aria-hidden="true" />
            <h3 className="font-display text-lg font-semibold">云端档案与跨设备同步</h3>
          </div>

          <p className="mt-3 text-sm text-[#525866] leading-relaxed">
            使用 Google 账号登录后，发布的视觉作品、AI 项目、文章专栏与创作思路都将实时保存至云端数据库。未登录时新建的内容会自动保存在当前浏览器本地。
          </p>

          <div className="mt-5 pt-5 border-t border-[#ECEEF2] grid grid-cols-2 gap-4 text-xs">
            <div>
              <p className="text-[#6B7280]">云端已同步档案</p>
              <p className="mt-1 font-display text-lg font-semibold text-[#111318] tabular-nums">
                {cloudArtworkCount + cloudEntryCount} 项
              </p>
              <p className="mt-0.5 text-[11px] text-[#858C9B] tabular-nums">
                作品 {cloudArtworkCount} · 项目/文章/思路 {cloudEntryCount}
              </p>
            </div>
            <div>
              <p className="text-[#6B7280]">本机新增记录</p>
              <p className="mt-1 font-display text-lg font-semibold text-[#111318] tabular-nums">
                {localArtworkCount + localEntryCount} 项
              </p>
              <p className="mt-0.5 text-[11px] text-[#858C9B] tabular-nums">
                作品 {localArtworkCount} · 项目/文章/思路 {localEntryCount}
              </p>
            </div>
          </div>

          {syncMessage && (
            <p className="mt-4 text-xs text-[#1D4ED8] bg-[#EFF6FF] border border-[#BFDBFE] rounded-lg px-3.5 py-2.5">
              {syncMessage}
            </p>
          )}

          <div className="mt-6 flex flex-wrap items-center gap-3">
            {authLoading ? (
              <p className="text-xs text-[#6B7280]">正在检查云端登录状态...</p>
            ) : user ? (
              <>
                <div className="w-full pb-2 text-xs text-[#525866]">
                  当前已登录：<span className="font-medium text-[#111318]">{user.displayName || user.email}</span>
                </div>
                {(cloudArtworkCount === 0 || cloudEntryCount === 0) && (
                  <button
                    type="button"
                    onClick={onSeedCloudShowcase}
                    disabled={syncBusy}
                    className="inline-flex items-center gap-2 px-4 py-2 text-xs font-medium text-white bg-[#2563EB] hover:bg-[#1D4ED8] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-50"
                  >
                    <UploadCloud className="w-4 h-4 shrink-0" aria-hidden="true" />
                    <span>{syncBusy ? '正在导入...' : '将示例档案同步到我的云端'}</span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={onSignOut}
                  className="inline-flex items-center gap-2 px-4 py-2 text-xs font-medium text-[#111318] border border-[#E4E6EB] hover:border-[#111318] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <LogOut className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span>退出登录</span>
                </button>
              </>
            ) : (
              <button
                type="button"
                onClick={onSignIn}
                className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-medium text-white bg-[#111318] hover:bg-[#2563EB] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <LogIn className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>使用 Google 登录同步云端</span>
              </button>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
