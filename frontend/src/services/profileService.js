import { SAMPLE_STUDENT_PROFILE } from '../data/sampleResearchData';
import authService from './authService';
import { getAuthToken } from './apiClient';

const PROFILE_STORAGE_KEY = 'scholarship_saathi_student_profile_v1';

/**
 * Manages student academic profile locally for UI development and maps cleanly
 * to the backend `user.profile` / `profileOverride` API contract.
 */
export const profileService = {
  async getProfile() {
    const token = getAuthToken();
    if (token) {
      try {
        const res = await authService.getMe();
        if (res?.user?.profile) {
          return {
            source: 'api',
            profile: {
              fullName: res.user.name,
              email: res.user.email,
              ...SAMPLE_STUDENT_PROFILE,
              ...res.user.profile,
            },
          };
        }
      } catch {
        // Fall through to local/sample profile when backend is unavailable
      }
    }

    try {
      const saved = localStorage.getItem(PROFILE_STORAGE_KEY);
      if (saved) {
        return {
          source: 'sample_local',
          profile: JSON.parse(saved),
        };
      }
    } catch {
      // Ignore storage read failure
    }

    return {
      source: 'sample',
      profile: SAMPLE_STUDENT_PROFILE,
    };
  },

  async saveProfile(profileData) {
    try {
      localStorage.setItem(PROFILE_STORAGE_KEY, JSON.stringify(profileData));
    } catch {
      // Ignore storage write failure
    }
    return {
      source: 'sample_local',
      profile: profileData,
    };
  },

  resetToSample() {
    try {
      localStorage.removeItem(PROFILE_STORAGE_KEY);
    } catch {
      // Ignore storage failure
    }
    return {
      source: 'sample',
      profile: SAMPLE_STUDENT_PROFILE,
    };
  },

  /**
   * Formats frontend profile into the API Contract `profileOverride` payload
   * accepted by POST /research/plan.
   */
  toApiProfileOverride(profile) {
    return {
      educationLevel: profile.educationLevel,
      country: profile.country,
      fieldOfStudy: profile.fieldOfStudy,
      gpaOrPercentage: profile.gpaOrPercentage,
      targetYear: Number(profile.targetYear) || undefined,
    };
  },
};

export default profileService;
