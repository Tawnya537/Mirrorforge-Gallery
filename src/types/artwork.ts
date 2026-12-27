export type MediaType = 'image' | 'video';
export type AspectRatio = '16:9' | '4:3' | '3:4' | '1:1' | '9:16';
export type Visibility = 'public' | 'draft';

export interface ArtworkParameters {
  resolution?: string;
  seed?: string;
  steps?: string;
  cfgScale?: string;
  sampler?: string;
  duration?: string;
  fps?: string;
  cameraMotion?: string;
  lora?: string;
}

export interface WorkflowStep {
  order: number;
  stage: string;
  tool: string;
  detail: string;
}

export interface Artwork {
  id: string;
  authorId: string;
  authorName: string;
  title: string;
  summary: string;
  mediaType: MediaType;
  mediaUrl: string;
  posterUrl: string;
  aspectRatio: AspectRatio;
  category: string;
  modelName: string;
  workflowEngine: string;
  prompt: string;
  negativePrompt: string;
  parameters: ArtworkParameters;
  workflowSteps: WorkflowStep[];
  workflowCode: string;
  tags: string[];
  visibility: Visibility;
  featured: boolean;
  createdAt: string;
  updatedAt: string;
  source?: 'seed' | 'local' | 'cloud';
}

export interface ArtworkFormInput {
  title: string;
  summary: string;
  mediaType: MediaType;
  mediaUrl: string;
  posterUrl: string;
  aspectRatio: AspectRatio;
  category: string;
  modelName: string;
  workflowEngine: string;
  prompt: string;
  negativePrompt: string;
  parameters: ArtworkParameters;
  workflowSteps: WorkflowStep[];
  workflowCode: string;
  tags: string[];
  visibility: Visibility;
  featured: boolean;
}

export interface CreatorProfile {
  uid: string;
  displayName: string;
  tagline: string;
  bio: string;
  specialty: string;
  location: string;
  website: string;
  updatedAt: string;
}

export interface GalleryFilter {
  mediaType: 'all' | MediaType;
  engine: string;
  category: string;
  search: string;
  onlyMine: boolean;
  currentUid?: string | null;
}

/**
 * Volumetric limits synchronized verbatim with firebase-blueprint.json & firestore.rules.
 */
export const ARTWORK_LIMITS = {
  idMaxLength: 128,
  idPattern: /^[a-zA-Z0-9_-]+$/,
  authorNameMax: 80,
  titleMax: 120,
  summaryMax: 500,
  mediaUrlMax: 1000,
  posterUrlMax: 1000,
  categoryMax: 60,
  modelNameMax: 100,
  workflowEngineMax: 80,
  promptMax: 4000,
  negativePromptMax: 2000,
  workflowCodeMax: 16000,
  workflowStepsMax: 12,
  stepStageMax: 60,
  stepToolMax: 80,
  stepDetailMax: 400,
  tagsMax: 10,
  tagItemMax: 32,
  paramLimits: {
    resolution: 40,
    seed: 40,
    steps: 20,
    cfgScale: 20,
    sampler: 60,
    duration: 30,
    fps: 20,
    cameraMotion: 120,
    lora: 160,
  },
} as const;
