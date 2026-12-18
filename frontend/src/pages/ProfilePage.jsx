import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  BookOpen,
  CheckCircle2,
  GraduationCap,
  MapPin,
  RotateCcw,
  Save,
  Sliders,
} from 'lucide-react';
import { Card, CardContent, CardFooter, CardHeader } from '../components/ui/Card';
import Button from '../components/ui/Button';
import Badge from '../components/ui/Badge';
import {
  ErrorState,
  LoadingState,
  SampleDataBanner,
} from '../components/ui/StateDisplay';
import profileService from '../services/profileService';

const FUNDING_OPTIONS = [
  'Full Tuition Waiver',
  'Monthly Living Stipend',
  'Merit-Based',
  'Need-Based',
  'Travel Grant',
  'Research Assistantship',
];

const DESTINATION_OPTIONS = [
  'Germany',
  'United Kingdom',
  'United States',
  'Singapore',
  'Canada',
  'Netherlands',
  'India (Domestic)',
];

export default function ProfilePage() {
  const [profile, setProfile] = useState(null);
  const [source, setSource] = useState('sample');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);
  const [savedNotice, setSavedNotice] = useState('');

  const loadProfile = async () => {
    setLoading(true);
    setError('');
    try {
      const res = await profileService.getProfile();
      setProfile(res.profile);
      setSource(res.source);
    } catch (err) {
      setError(err?.message || 'Unable to load student profile.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadProfile();
  }, []);

  const handleFieldChange = (field, value) => {
    setSavedNotice('');
    setProfile((prev) => ({ ...prev, [field]: value }));
  };

  const handleToggleArrayItem = (field, item) => {
    setSavedNotice('');
    setProfile((prev) => {
      const current = Array.isArray(prev[field]) ? prev[field] : [];
      const exists = current.includes(item);
      return {
        ...prev,
        [field]: exists
          ? current.filter((x) => x !== item)
          : [...current, item],
      };
    });
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    setSavedNotice('');
    try {
      const res = await profileService.saveProfile(profile);
      setProfile(res.profile);
      setSource(res.source);
      setSavedNotice(
        'Student profile saved locally for research planning context.'
      );
    } catch (err) {
      setError(err?.message || 'Failed to save student profile.');
    } finally {
      setSaving(false);
    }
  };

  const handleReset = () => {
    const res = profileService.resetToSample();
    setProfile(res.profile);
    setSource(res.source);
    setSavedNotice('Restored default sample student profile.');
  };

  if (loading) {
    return (
      <div className="mx-auto max-w-5xl px-4 py-8 sm:px-6 lg:px-8">
        <LoadingState
          title="Loading student profile..."
          description="Retrieving your academic and scholarship preference settings."
        />
      </div>
    );
  }

  if (error || !profile) {
    return (
      <div className="mx-auto max-w-5xl px-4 py-8 sm:px-6 lg:px-8">
        <ErrorState
          title="Profile Load Error"
          message={error || 'Profile data is unavailable.'}
          onRetry={loadProfile}
        />
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-5xl px-4 py-8 sm:px-6 lg:px-8">
      {source !== 'api' && <SampleDataBanner compact className="mb-6" />}

      {/* Header */}
      <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <Badge tone="blue">Student Profile</Badge>
            {source !== 'api' && (
              <Badge tone="sample" dot>
                Sample Profile Data
              </Badge>
            )}
          </div>
          <h1 className="mt-2.5 font-display text-2xl font-bold text-navy-900 sm:text-3xl">
            Academic & Scholarship Context
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            ScholarshipSaathi uses these details to tailor research plans and
            evaluate eligibility alignment.
          </p>
        </div>

        <Link
          to="/dashboard"
          className="inline-flex items-center gap-1.5 rounded-lg bg-navy-900 px-4 py-2.5 text-sm font-medium text-white hover:bg-navy-800 self-start"
        >
          Go to Dashboard
          <ArrowRight className="h-4 w-4" aria-hidden="true" />
        </Link>
      </div>

      {savedNotice && (
        <div
          role="status"
          className="mb-6 flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-medium text-emerald-900"
        >
          <CheckCircle2 className="h-4 w-4 text-emerald-700" aria-hidden="true" />
          {savedNotice}
        </div>
      )}

      <form onSubmit={handleSave} className="space-y-6">
        {/* Academic Information */}
        <Card>
          <CardHeader className="flex items-center gap-2">
            <GraduationCap className="h-4 w-4 text-blue-600" aria-hidden="true" />
            <h2 className="text-base font-bold text-navy-900">
              Academic Information
            </h2>
          </CardHeader>
          <CardContent className="grid gap-4 sm:grid-cols-2">
            <div>
              <label
                htmlFor="profile-fullname"
                className="block text-xs font-semibold text-navy-900"
              >
                Full Name
              </label>
              <input
                id="profile-fullname"
                type="text"
                value={profile.fullName || ''}
                onChange={(e) => handleFieldChange('fullName', e.target.value)}
                className="mt-1.5 w-full rounded-lg border border-slate-300 px-3.5 py-2 text-sm text-slate-900 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-100"
              />
            </div>

            <div>
              <label
                htmlFor="profile-institution"
                className="block text-xs font-semibold text-navy-900"
              >
                Current Institution
              </label>
              <input
                id="profile-institution"
                type="text"
                value={profile.institution || ''}
                onChange={(e) =>
                  handleFieldChange('institution', e.target.value)
                }
                className="mt-1.5 w-full rounded-lg border border-slate-300 px-3.5 py-2 text-sm text-slate-900 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-100"
              />
            </div>

            <div>
              <label
                htmlFor="profile-gpa"
                className="block text-xs font-semibold text-navy-900"
              >
                GPA / Percentage
              </label>
              <input
                id="profile-gpa"
                type="text"
                value={profile.gpaOrPercentage || ''}
                onChange={(e) =>
                  handleFieldChange('gpaOrPercentage', e.target.value)
                }
                placeholder="e.g., 8.74 / 10.0 CGPA"
                className="mt-1.5 w-full rounded-lg border border-slate-300 px-3.5 py-2 text-sm text-slate-900 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-100"
              />
            </div>

            <div>
              <label
                htmlFor="profile-tests"
                className="block text-xs font-semibold text-navy-900"
              >
                Language / Standardized Tests
              </label>
              <input
                id="profile-tests"
                type="text"
                value={profile.languageTests || ''}
                onChange={(e) =>
                  handleFieldChange('languageTests', e.target.value)
                }
                placeholder="e.g., IELTS 7.5, GRE 322"
                className="mt-1.5 w-full rounded-lg border border-slate-300 px-3.5 py-2 text-sm text-slate-900 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-100"
              />
            </div>
          </CardContent>
        </Card>

        {/* Course and Year */}
        <Card>
          <CardHeader className="flex items-center gap-2">
            <BookOpen className="h-4 w-4 text-blue-600" aria-hidden="true" />
            <h2 className="text-base font-bold text-navy-900">
              Course & Academic Year
            </h2>
          </CardHeader>
          <CardContent className="grid gap-4 sm:grid-cols-2">
            <div>
              <label
                htmlFor="profile-course"
                className="block text-xs font-semibold text-navy-900"
              >
                Current Course / Degree
              </label>
              <input
                id="profile-course"
                type="text"
                value={profile.courseName || ''}
                onChange={(e) =>
                  handleFieldChange('courseName', e.target.value)
                }
                className="mt-1.5 w-full rounded-lg border border-slate-300 px-3.5 py-2 text-sm text-slate-900 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-100"
              />
            </div>

            <div>
              <label
                htmlFor="profile-field"
                className="block text-xs font-semibold text-navy-900"
              >
                Field of Study
              </label>
              <input
                id="profile-field"
                type="text"
                value={profile.fieldOfStudy || ''}
                onChange={(e) =>
                  handleFieldChange('fieldOfStudy', e.target.value)
                }
                className="mt-1.5 w-full rounded-lg border border-slate-300 px-3.5 py-2 text-sm text-slate-900 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-100"
              />
            </div>

            <div>
              <label
                htmlFor="profile-current-year"
                className="block text-xs font-semibold text-navy-900"
              >
                Current Academic Year
              </label>
              <input
                id="profile-current-year"
                type="text"
                value={profile.currentYear || ''}
                onChange={(e) =>
                  handleFieldChange('currentYear', e.target.value)
                }
                className="mt-1.5 w-full rounded-lg border border-slate-300 px-3.5 py-2 text-sm text-slate-900 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-100"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label
                  htmlFor="profile-target-degree"
                  className="block text-xs font-semibold text-navy-900"
                >
                  Target Degree
                </label>
                <select
                  id="profile-target-degree"
                  value={profile.targetDegree || 'Masters (MS / M.Sc.)'}
                  onChange={(e) =>
                    handleFieldChange('targetDegree', e.target.value)
                  }
                  className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-blue-600 focus:outline-none"
                >
                  <option>Undergraduate</option>
                  <option>Masters (MS / M.Sc.)</option>
                  <option>PhD / Doctoral</option>
                  <option>Postdoctoral</option>
                </select>
              </div>

              <div>
                <label
                  htmlFor="profile-target-year"
                  className="block text-xs font-semibold text-navy-900"
                >
                  Target Intake Year
                </label>
                <input
                  id="profile-target-year"
                  type="number"
                  min={2025}
                  max={2035}
                  value={profile.targetYear || 2027}
                  onChange={(e) =>
                    handleFieldChange('targetYear', Number(e.target.value))
                  }
                  className="mt-1.5 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-blue-600 focus:outline-none"
                />
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Location */}
        <Card>
          <CardHeader className="flex items-center gap-2">
            <MapPin className="h-4 w-4 text-blue-600" aria-hidden="true" />
            <h2 className="text-base font-bold text-navy-900">Location</h2>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label
                  htmlFor="profile-country"
                  className="block text-xs font-semibold text-navy-900"
                >
                  Home Country / Citizenship
                </label>
                <input
                  id="profile-country"
                  type="text"
                  value={profile.country || ''}
                  onChange={(e) =>
                    handleFieldChange('country', e.target.value)
                  }
                  className="mt-1.5 w-full rounded-lg border border-slate-300 px-3.5 py-2 text-sm text-slate-900 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-100"
                />
              </div>

              <div>
                <label
                  htmlFor="profile-city"
                  className="block text-xs font-semibold text-navy-900"
                >
                  City / State
                </label>
                <input
                  id="profile-city"
                  type="text"
                  value={profile.stateOrCity || ''}
                  onChange={(e) =>
                    handleFieldChange('stateOrCity', e.target.value)
                  }
                  className="mt-1.5 w-full rounded-lg border border-slate-300 px-3.5 py-2 text-sm text-slate-900 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-100"
                />
              </div>
            </div>

            <div>
              <span className="block text-xs font-semibold text-navy-900">
                Preferred Study Destinations
              </span>
              <div className="mt-2 flex flex-wrap gap-2">
                {DESTINATION_OPTIONS.map((dest) => {
                  const active = (profile.preferredDestinations || []).includes(
                    dest
                  );
                  return (
                    <button
                      key={dest}
                      type="button"
                      onClick={() =>
                        handleToggleArrayItem('preferredDestinations', dest)
                      }
                      className={`rounded-full border px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer ${
                        active
                          ? 'border-navy-900 bg-navy-900 text-white'
                          : 'border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100'
                      }`}
                    >
                      {dest}
                    </button>
                  );
                })}
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Preferences */}
        <Card>
          <CardHeader className="flex items-center gap-2">
            <Sliders className="h-4 w-4 text-blue-600" aria-hidden="true" />
            <h2 className="text-base font-bold text-navy-900">
              Scholarship Preferences
            </h2>
          </CardHeader>
          <CardContent className="space-y-4">
            <div>
              <span className="block text-xs font-semibold text-navy-900">
                Funding Priorities
              </span>
              <div className="mt-2 flex flex-wrap gap-2">
                {FUNDING_OPTIONS.map((opt) => {
                  const active = (profile.fundingFocus || []).includes(opt);
                  return (
                    <button
                      key={opt}
                      type="button"
                      onClick={() => handleToggleArrayItem('fundingFocus', opt)}
                      className={`rounded-full border px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer ${
                        active
                          ? 'border-blue-600 bg-blue-50 text-blue-900'
                          : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                      }`}
                    >
                      {opt}
                    </button>
                  );
                })}
              </div>
            </div>

            <label className="flex items-start gap-3 rounded-xl border border-slate-200 bg-slate-50/70 p-3.5 cursor-pointer">
              <input
                type="checkbox"
                checked={Boolean(profile.financialNeedConsidered)}
                onChange={(e) =>
                  handleFieldChange('financialNeedConsidered', e.target.checked)
                }
                className="mt-0.5 h-4 w-4 rounded border-slate-300 text-blue-600 focus:ring-blue-500"
              />
              <div>
                <span className="block text-sm font-semibold text-navy-900">
                  Include Need-Based & Co-Funded Grants
                </span>
                <span className="block text-xs text-slate-600">
                  Surface scholarships that consider family income or financial
                  need alongside merit.
                </span>
              </div>
            </label>

            <div>
              <label
                htmlFor="profile-notes"
                className="block text-xs font-semibold text-navy-900"
              >
                Additional Research Notes
              </label>
              <textarea
                id="profile-notes"
                rows={3}
                value={profile.notes || ''}
                onChange={(e) => handleFieldChange('notes', e.target.value)}
                className="mt-1.5 w-full rounded-lg border border-slate-300 px-3.5 py-2 text-sm text-slate-900 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-100"
              />
            </div>
          </CardContent>
          <CardFooter className="flex flex-wrap items-center justify-between gap-3">
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={handleReset}
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              Reset to Sample Profile
            </Button>

            <Button type="submit" variant="primary" loading={saving}>
              <Save className="h-4 w-4" aria-hidden="true" />
              Save Preferences
            </Button>
          </CardFooter>
        </Card>
      </form>
    </div>
  );
}
