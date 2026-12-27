import { useCallback, useEffect, useMemo, useState } from 'react';
import { AboutCreatorSection } from './components/AboutCreatorSection';
import { ArticlesSection } from './components/ArticlesSection';
import { ArtworkDetailModal } from './components/ArtworkDetailModal';
import { ArtworkUploadModal } from './components/ArtworkUploadModal';
import { EntryDetailModal } from './components/EntryDetailModal';
import { EntryEditorModal } from './components/EntryEditorModal';
import { ErrorBoundary } from './components/ErrorBoundary';
import { GalleryGrid } from './components/GalleryGrid';
import { HeroSection } from './components/HeroSection';
import { IdeasSection } from './components/IdeasSection';
import { Navbar } from './components/Navbar';
import { ProjectsSection } from './components/ProjectsSection';
import { WorkflowLibrarySection } from './components/WorkflowLibrarySection';
import { DEFAULT_CREATOR_PROFILE, SEED_ARTWORKS } from './data/seedArtworks';
import { SEED_ENTRIES } from './data/seedEntries';
import {
  createCloudArtwork,
  createLocalArtwork,
  deleteCloudArtwork,
  deleteLocalArtwork,
  fetchCreatorCloudArtworks,
  fetchCreatorProfile,
  fetchPublicCloudArtworks,
  getVisibleSeedArtworks,
  loadLocalArtworks,
  saveCreatorProfile,
  updateCloudArtwork,
  updateLocalArtwork,
} from './lib/artworkRepository';
import {
  createCloudEntry,
  createLocalEntry,
  deleteCloudEntry,
  deleteLocalEntry,
  fetchCreatorCloudEntries,
  fetchPublicCloudEntries,
  getVisibleSeedEntries,
  loadLocalEntries,
  updateCloudEntry,
  updateLocalEntry,
} from './lib/entryRepository';
import {
  auth,
  onAuthStateChanged,
  signInWithGoogle,
  signOutAccount,
  testConnection,
  type User,
} from './lib/firebase';
import { deleteLocalMediaUrl } from './lib/mediaStore';
import type { Artwork, ArtworkFormInput, CreatorProfile, GalleryFilter } from './types/artwork';
import type { EntryType, StudioEntry, StudioEntryFormInput } from './types/entry';
import { computeGalleryStats, filterArtworks } from './utils/artworkLogic';

function PortfolioApp() {
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);

  const [cloudArtworks, setCloudArtworks] = useState<Artwork[]>([]);
  const [localArtworks, setLocalArtworks] = useState<Artwork[]>(() => loadLocalArtworks());
  const [seedArtworks, setSeedArtworks] = useState<Artwork[]>(() => getVisibleSeedArtworks());

  const [cloudEntries, setCloudEntries] = useState<StudioEntry[]>([]);
  const [localEntries, setLocalEntries] = useState<StudioEntry[]>(() => loadLocalEntries());
  const [seedEntries, setSeedEntries] = useState<StudioEntry[]>(() => getVisibleSeedEntries());

  const [profile, setProfile] = useState<CreatorProfile>(DEFAULT_CREATOR_PROFILE);

  const [syncBusy, setSyncBusy] = useState(false);
  const [syncMessage, setSyncMessage] = useState<string | null>(null);

  const [selectedArtwork, setSelectedArtwork] = useState<Artwork | null>(null);
  const [uploadModalOpen, setUploadModalOpen] = useState(false);
  const [editingArtwork, setEditingArtwork] = useState<Artwork | null>(null);
  const [templateArtwork, setTemplateArtwork] = useState<Artwork | null>(null);

  const [selectedEntry, setSelectedEntry] = useState<StudioEntry | null>(null);
  const [entryEditorOpen, setEntryEditorOpen] = useState(false);
  const [entryEditorInitialType, setEntryEditorInitialType] = useState<EntryType>('project');
  const [editingEntry, setEditingEntry] = useState<StudioEntry | null>(null);

  const [filter, setFilter] = useState<GalleryFilter>({
    mediaType: 'all',
    engine: 'all',
    category: 'all',
    search: '',
    onlyMine: false,
    currentUid: null,
  });

  // Startup Firestore connectivity verification & auth subscription
  useEffect(() => {
    void testConnection();
    const unsubscribe = onAuthStateChanged(auth, (nextUser) => {
      setUser(nextUser);
      setAuthReady(true);
      setFilter((prev) => ({
        ...prev,
        currentUid: nextUser?.uid ?? null,
        onlyMine: nextUser ? prev.onlyMine : false,
      }));
    });
    return unsubscribe;
  }, []);

  const refreshCloudData = useCallback(async (activeUser: User | null) => {
    try {
      const [publicArtworks, publicEntries] = await Promise.all([
        fetchPublicCloudArtworks(),
        fetchPublicCloudEntries(),
      ]);

      let mergedArtworks = publicArtworks;
      let mergedEntries = publicEntries;

      if (activeUser) {
        const [myArtworks, myEntries, cloudProfile] = await Promise.all([
          fetchCreatorCloudArtworks(activeUser.uid),
          fetchCreatorCloudEntries(activeUser.uid),
          fetchCreatorProfile(activeUser.uid),
        ]);

        const artworkMap = new Map<string, Artwork>();
        for (const item of [...myArtworks, ...publicArtworks]) {
          artworkMap.set(item.id, item);
        }
        mergedArtworks = Array.from(artworkMap.values()).sort((a, b) =>
          b.createdAt.localeCompare(a.createdAt),
        );

        const entryMap = new Map<string, StudioEntry>();
        for (const item of [...myEntries, ...publicEntries]) {
          entryMap.set(item.id, item);
        }
        mergedEntries = Array.from(entryMap.values()).sort((a, b) =>
          b.createdAt.localeCompare(a.createdAt),
        );

        if (cloudProfile) {
          setProfile(cloudProfile);
        } else {
          setProfile((prev) => ({
            ...prev,
            uid: activeUser.uid,
            displayName: activeUser.displayName || prev.displayName,
          }));
        }
      }

      setCloudArtworks(mergedArtworks);
      setCloudEntries(mergedEntries);
    } catch {
      // Fall back quietly to local + seed works when offline or unconfigured
    }
  }, []);

  useEffect(() => {
    if (!authReady) return;
    void refreshCloudData(user);
  }, [authReady, user, refreshCloudData]);

  // Combine cloud artworks + local artworks + curated showcase seeds (deduplicated)
  const allArtworks = useMemo(() => {
    const map = new Map<string, Artwork>();
    for (const item of cloudArtworks) {
      map.set(item.id, item);
    }
    for (const item of localArtworks) {
      if (!map.has(item.id)) {
        map.set(item.id, item);
      }
    }
    for (const item of seedArtworks) {
      if (!map.has(item.id)) {
        map.set(item.id, item);
      }
    }
    return Array.from(map.values()).sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  }, [cloudArtworks, localArtworks, seedArtworks]);

  // Combine cloud entries + local entries + curated starter seeds (deduplicated)
  const allEntries = useMemo(() => {
    const map = new Map<string, StudioEntry>();
    for (const item of cloudEntries) {
      map.set(item.id, item);
    }
    for (const item of localEntries) {
      if (!map.has(item.id)) {
        map.set(item.id, item);
      }
    }
    for (const item of seedEntries) {
      if (!map.has(item.id)) {
        map.set(item.id, item);
      }
    }
    return Array.from(map.values()).sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  }, [cloudEntries, localEntries, seedEntries]);

  const featuredArtwork = useMemo(() => {
    return allArtworks.find((a) => a.featured) || allArtworks[0] || null;
  }, [allArtworks]);

  const stats = useMemo(() => computeGalleryStats(allArtworks), [allArtworks]);

  const studioCounts = useMemo(() => {
    let projects = 0;
    let articles = 0;
    let ideas = 0;
    for (const item of allEntries) {
      if (item.entryType === 'project') projects += 1;
      else if (item.entryType === 'article') articles += 1;
      else if (item.entryType === 'idea') ideas += 1;
    }
    return { projects, articles, ideas };
  }, [allEntries]);

  const engineOptions = useMemo(() => {
    const set = new Set<string>();
    for (const item of allArtworks) {
      const normalized = item.workflowEngine.trim();
      if (normalized) set.add(normalized);
    }
    return Array.from(set).slice(0, 6);
  }, [allArtworks]);

  const filteredArtworks = useMemo(
    () => filterArtworks(allArtworks, filter),
    [allArtworks, filter],
  );

  // Artwork modal handlers
  const handleOpenNewUpload = () => {
    setEntryEditorOpen(false);
    setEditingEntry(null);
    setEditingArtwork(null);
    setTemplateArtwork(null);
    setUploadModalOpen(true);
  };

  const handleReuseWorkflow = (artwork: Artwork) => {
    setSelectedArtwork(null);
    setEditingArtwork(null);
    setTemplateArtwork(artwork);
    setUploadModalOpen(true);
  };

  const handleEditArtwork = (artwork: Artwork) => {
    setSelectedArtwork(null);
    setTemplateArtwork(null);
    setEditingArtwork(artwork);
    setUploadModalOpen(true);
  };

  const handleSubmitArtwork = async (
    input: ArtworkFormInput,
    editingTarget: Artwork | null,
  ) => {
    if (editingTarget) {
      if (editingTarget.source === 'cloud' && user) {
        const updated = await updateCloudArtwork(editingTarget, input);
        setCloudArtworks((prev) =>
          prev.map((item) => (item.id === updated.id ? updated : item)),
        );
      } else {
        const updated = updateLocalArtwork(editingTarget, input);
        setLocalArtworks(loadLocalArtworks());
        setSeedArtworks(getVisibleSeedArtworks());
        setSelectedArtwork(updated);
      }
    } else if (user && user.emailVerified) {
      const created = await createCloudArtwork(
        input,
        user.uid,
        profile.displayName || user.displayName || '创作者',
      );
      setCloudArtworks((prev) => [created, ...prev]);
      setSyncMessage(`已将「${created.title}」同步发布至云端画廊。`);
    } else {
      createLocalArtwork(input, 'local-creator', profile.displayName);
      setLocalArtworks(loadLocalArtworks());
    }

    setUploadModalOpen(false);
    setEditingArtwork(null);
    setTemplateArtwork(null);
  };

  const handleDeleteArtwork = async (artwork: Artwork) => {
    if (artwork.source === 'cloud' && user) {
      await deleteCloudArtwork(artwork.id);
      setCloudArtworks((prev) => prev.filter((item) => item.id !== artwork.id));
    } else {
      deleteLocalArtwork(artwork);
      await deleteLocalMediaUrl(artwork.mediaUrl);
      setLocalArtworks(loadLocalArtworks());
      setSeedArtworks(getVisibleSeedArtworks());
    }
    setSelectedArtwork(null);
  };

  // StudioEntry (Project / Article / Idea) handlers
  const handleOpenEntryEditor = (type: EntryType) => {
    setUploadModalOpen(false);
    setEditingArtwork(null);
    setTemplateArtwork(null);
    setEditingEntry(null);
    setEntryEditorInitialType(type);
    setEntryEditorOpen(true);
  };

  const handleEditEntry = (entry: StudioEntry) => {
    setSelectedEntry(null);
    setEditingEntry(entry);
    setEntryEditorInitialType(entry.entryType);
    setEntryEditorOpen(true);
  };

  const handleSubmitEntry = async (
    input: StudioEntryFormInput,
    editingTarget: StudioEntry | null,
  ) => {
    if (editingTarget) {
      if (editingTarget.source === 'cloud' && user) {
        const updated = await updateCloudEntry(editingTarget, input);
        setCloudEntries((prev) =>
          prev.map((item) => (item.id === updated.id ? updated : item)),
        );
        setSelectedEntry(updated);
      } else {
        const updated = updateLocalEntry(editingTarget, input);
        setLocalEntries(loadLocalEntries());
        setSeedEntries(getVisibleSeedEntries());
        setSelectedEntry(updated);
      }
    } else if (user && user.emailVerified) {
      const created = await createCloudEntry(
        input,
        user.uid,
        profile.displayName || user.displayName || '创作者',
      );
      setCloudEntries((prev) => [created, ...prev]);
      setSyncMessage(`已将「${created.title}」同步发布至云端档案。`);
    } else {
      createLocalEntry(input, 'local-creator', profile.displayName);
      setLocalEntries(loadLocalEntries());
    }

    setEntryEditorOpen(false);
    setEditingEntry(null);
  };

  const handleQuickCreateIdea = async (input: StudioEntryFormInput) => {
    if (user && user.emailVerified) {
      const created = await createCloudEntry(
        input,
        user.uid,
        profile.displayName || user.displayName || '创作者',
      );
      setCloudEntries((prev) => [created, ...prev]);
      setSyncMessage(`已将灵感「${created.title}」保存至云端。`);
    } else {
      createLocalEntry(input, 'local-creator', profile.displayName);
      setLocalEntries(loadLocalEntries());
    }
  };

  const handleDeleteEntry = async (entry: StudioEntry) => {
    if (entry.source === 'cloud' && user) {
      await deleteCloudEntry(entry.id);
      setCloudEntries((prev) => prev.filter((item) => item.id !== entry.id));
    } else {
      deleteLocalEntry(entry);
      if (entry.coverUrl) {
        await deleteLocalMediaUrl(entry.coverUrl);
      }
      setLocalEntries(loadLocalEntries());
      setSeedEntries(getVisibleSeedEntries());
    }
    setSelectedEntry(null);
  };

  const handleSignIn = async () => {
    setSyncMessage(null);
    try {
      await signInWithGoogle();
      setSyncMessage('已通过 Google 登录，新发布的作品、项目、文章与思路将自动保存至云端。');
    } catch {
      setSyncMessage('登录窗口被取消或受阻，请允许弹窗后重试。');
    }
  };

  const handleSignOut = async () => {
    await signOutAccount();
    setProfile(DEFAULT_CREATOR_PROFILE);
    setSyncMessage('已退出云端账号，当前以访客与本地创作模式浏览。');
  };

  const handleSaveProfile = async (next: Omit<CreatorProfile, 'updatedAt'>) => {
    const saved = await saveCreatorProfile(next);
    setProfile(saved);
    setSyncMessage('创作者简介已更新并同步至云端。');
  };

  const handleSeedCloudShowcase = async () => {
    if (!user || !user.emailVerified) return;
    setSyncBusy(true);
    setSyncMessage(null);
    try {
      const createdArtworks: Artwork[] = [];
      const createdEntries: StudioEntry[] = [];

      if (cloudArtworks.length === 0) {
        for (const seed of SEED_ARTWORKS.slice(0, 6)) {
          const created = await createCloudArtwork(
            {
              title: seed.title,
              summary: seed.summary,
              mediaType: seed.mediaType,
              mediaUrl: seed.mediaUrl,
              posterUrl: seed.posterUrl,
              aspectRatio: seed.aspectRatio,
              category: seed.category,
              modelName: seed.modelName,
              workflowEngine: seed.workflowEngine,
              prompt: seed.prompt,
              negativePrompt: seed.negativePrompt,
              parameters: seed.parameters,
              workflowSteps: seed.workflowSteps,
              workflowCode: seed.workflowCode,
              tags: seed.tags,
              visibility: 'public',
              featured: seed.featured,
            },
            user.uid,
            profile.displayName || user.displayName || seed.authorName,
          );
          createdArtworks.push(created);
        }
        setCloudArtworks((prev) => [...createdArtworks, ...prev]);
      }

      if (cloudEntries.length === 0) {
        for (const seed of SEED_ENTRIES) {
          const created = await createCloudEntry(
            {
              entryType: seed.entryType,
              title: seed.title,
              summary: seed.summary,
              content: seed.content,
              category: seed.category,
              status: seed.status,
              coverUrl: seed.coverUrl,
              demoUrl: seed.demoUrl,
              repoUrl: seed.repoUrl,
              promptSnippet: seed.promptSnippet,
              techStack: seed.techStack,
              tags: seed.tags,
              readingTime: seed.readingTime,
              visibility: 'public',
            },
            user.uid,
            profile.displayName || user.displayName || seed.authorName,
          );
          createdEntries.push(created);
        }
        setCloudEntries((prev) => [...createdEntries, ...prev]);
      }

      setSyncMessage(
        `已同步 ${createdArtworks.length} 件视觉作品与 ${createdEntries.length} 篇项目/文章/思路至你的云端档案。`,
      );
    } catch {
      setSyncMessage('同步示例档案时遇到错误，请稍后重试。');
    } finally {
      setSyncBusy(false);
    }
  };

  const canManageArtwork = (artwork: Artwork): boolean => {
    if (artwork.source === 'cloud') {
      return Boolean(user && artwork.authorId === user.uid);
    }
    return true;
  };

  const canManageEntry = (entry: StudioEntry): boolean => {
    if (entry.source === 'cloud') {
      return Boolean(user && entry.authorId === user.uid);
    }
    return true;
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#FAFAFB] text-[#111318]">
      <Navbar onOpenUpload={handleOpenNewUpload} />

      <main className="flex-1">
        <HeroSection
          featuredArtwork={featuredArtwork}
          profile={profile}
          stats={stats}
          studioCounts={studioCounts}
          onSelectArtwork={setSelectedArtwork}
          onOpenUpload={handleOpenNewUpload}
        />

        <GalleryGrid
          artworks={filteredArtworks}
          totalCount={allArtworks.length}
          filter={filter}
          engines={engineOptions}
          isSignedIn={Boolean(user)}
          onFilterChange={setFilter}
          onSelectArtwork={setSelectedArtwork}
          onOpenUpload={handleOpenNewUpload}
        />

        <ProjectsSection
          entries={allEntries}
          onSelectEntry={setSelectedEntry}
          onCreateProject={() => handleOpenEntryEditor('project')}
        />

        <ArticlesSection
          entries={allEntries}
          onSelectEntry={setSelectedEntry}
          onCreateArticle={() => handleOpenEntryEditor('article')}
        />

        <IdeasSection
          entries={allEntries}
          onSelectEntry={setSelectedEntry}
          onQuickCreateIdea={handleQuickCreateIdea}
          onOpenFullIdeaEditor={() => handleOpenEntryEditor('idea')}
        />

        <WorkflowLibrarySection
          artworks={allArtworks}
          onSelectArtwork={setSelectedArtwork}
          onReuseWorkflow={handleReuseWorkflow}
        />

        <AboutCreatorSection
          profile={profile}
          user={user}
          authLoading={!authReady}
          cloudArtworkCount={cloudArtworks.length}
          localArtworkCount={localArtworks.length}
          cloudEntryCount={cloudEntries.length}
          localEntryCount={localEntries.length}
          syncBusy={syncBusy}
          syncMessage={syncMessage}
          onSignIn={handleSignIn}
          onSignOut={handleSignOut}
          onSaveProfile={handleSaveProfile}
          onSeedCloudShowcase={handleSeedCloudShowcase}
        />
      </main>

      <footer className="border-t border-[#E4E6EB] bg-white py-8">
        <div className="max-w-[1360px] mx-auto px-5 sm:px-8 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-[#6B7280]">
          <p>
            © {new Date().getFullYear()} 造境画廊 <span aria-hidden="true">·</span> {profile.displayName}
          </p>
          <div className="flex flex-wrap items-center justify-center gap-6">
            <a href="#gallery" className="hover:text-[#111318] transition-colors">
              视觉作品
            </a>
            <a href="#projects" className="hover:text-[#111318] transition-colors">
              AI 项目
            </a>
            <a href="#articles" className="hover:text-[#111318] transition-colors">
              文章专栏
            </a>
            <a href="#ideas" className="hover:text-[#111318] transition-colors">
              创作思路
            </a>
            <button
              type="button"
              onClick={handleOpenNewUpload}
              className="hover:text-[#111318] transition-colors cursor-pointer"
            >
              发布内容
            </button>
          </div>
        </div>
      </footer>

      {selectedArtwork && (
        <ArtworkDetailModal
          artwork={selectedArtwork}
          canManage={canManageArtwork(selectedArtwork)}
          onClose={() => setSelectedArtwork(null)}
          onEdit={handleEditArtwork}
          onDelete={handleDeleteArtwork}
          onReuseWorkflow={handleReuseWorkflow}
        />
      )}

      {uploadModalOpen && (
        <ArtworkUploadModal
          editingArtwork={editingArtwork}
          templateArtwork={templateArtwork}
          isSignedIn={Boolean(user)}
          onClose={() => {
            setUploadModalOpen(false);
            setEditingArtwork(null);
            setTemplateArtwork(null);
          }}
          onSwitchToEntry={(type) => handleOpenEntryEditor(type)}
          onSubmit={handleSubmitArtwork}
        />
      )}

      {selectedEntry && (
        <EntryDetailModal
          entry={selectedEntry}
          canManage={canManageEntry(selectedEntry)}
          onClose={() => setSelectedEntry(null)}
          onEdit={handleEditEntry}
          onDelete={handleDeleteEntry}
        />
      )}

      {entryEditorOpen && (
        <EntryEditorModal
          initialType={entryEditorInitialType}
          editingEntry={editingEntry}
          isSignedIn={Boolean(user)}
          onClose={() => {
            setEntryEditorOpen(false);
            setEditingEntry(null);
          }}
          onSwitchToArtwork={() => handleOpenNewUpload()}
          onSubmit={handleSubmitEntry}
        />
      )}
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <PortfolioApp />
    </ErrorBoundary>
  );
}
