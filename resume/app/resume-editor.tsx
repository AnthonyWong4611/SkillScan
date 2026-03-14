import { RENDER_STYLED_DRAFT_ENDPOINT } from '@/constants/api';
import { platformStyles } from '@/constants/platform-styles';
import { uiPatterns } from '@/constants/ui-patterns';
import { useTheme } from '@/contexts/ThemeProvider';
import type {
  FeedbackData,
  ParsedResumeEducationItem,
  ParsedResumeExperienceItem,
  ParsedResumeProjectItem,
  ParsedResumeSkillItem,
} from '@/types/feedback';
import type { EditableResumeSuggestion } from '@/types/resume-editor';
import { getLatestEditableResumeSession } from '@/utils/latestEditableResume';
import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import React, { useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Image,
  Linking,
  Platform,
  ScrollView,
  Text,
  TouchableOpacity,
  useWindowDimensions,
  View,
} from 'react-native';

let NativePdf: any = null;
if (Platform.OS !== 'web') {
  try {
    NativePdf = require('react-native-pdf').default;
  } catch (error) {
    console.warn('react-native-pdf is unavailable in this runtime:', error);
  }
}

type ResumeSectionKey =
  | 'summary'
  | 'experience'
  | 'projects'
  | 'skills'
  | 'education'
  | 'general';

const iconBgByColorClass = {
  red: '#FEE2E2',
  amber: '#FEF3C7',
  blue: '#DBEAFE',
} as const;

const inlineToneByColorClass = {
  red: { bg: '#FFF1F2', border: '#FCA5A5' },
  amber: { bg: '#FFFBEB', border: '#FCD34D' },
  blue: { bg: '#EEF2FF', border: '#A5B4FC' },
} as const;

const darkInlineToneByColorClass = {
  red: { bg: '#3A1F24', border: '#B91C1C', text: '#FFE4E6' },
  amber: { bg: '#3A3117', border: '#D97706', text: '#FEF3C7' },
  blue: { bg: '#1F2940', border: '#4F46E5', text: '#E0E7FF' },
} as const;

function normalizeSuggestionText(text: string) {
  return text
    .replace(/^[•*\-\d.\s]+/, '')
    .replace(/\s+/g, ' ')
    .trim()
    .toLowerCase();
}

function dedupeSuggestionList(items: EditableResumeSuggestion[]) {
  const seen = new Set<string>();
  return items.filter((item) => {
    const key = normalizeSuggestionText(item.text);
    if (!key || seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}

function inferSuggestionSection(item: EditableResumeSuggestion): ResumeSectionKey {
  const haystack = `${item.title} ${item.text}`.toLowerCase();
  if (haystack.includes('skill')) return 'skills';
  if (haystack.includes('education') || haystack.includes('coursework') || haystack.includes('gpa')) {
    return 'education';
  }
  if (haystack.includes('project') || haystack.includes('portfolio')) return 'projects';
  if (haystack.includes('summary') || haystack.includes('objective') || haystack.includes('profile')) {
    return 'summary';
  }
  if (
    haystack.includes('experience') ||
    haystack.includes('bullet') ||
    haystack.includes('impact') ||
    haystack.includes('quantif') ||
    haystack.includes('achievement')
  ) {
    return 'experience';
  }
  return 'general';
}

function getSectionSuggestions(
  suggestions: EditableResumeSuggestion[],
  selectedIds: Set<string>,
  section: ResumeSectionKey
) {
  return suggestions.filter((item) => {
    if (!selectedIds.has(item.id)) return false;
    const inferred = inferSuggestionSection(item);
    return inferred === section || (section === 'experience' && inferred === 'general');
  });
}

function formatDateBits(
  startSource?: string | null,
  endSource?: string | null,
  isCurrent?: boolean | null
) {
  const endLabel = isCurrent ? 'Present' : endSource;
  return [startSource, endLabel].filter(Boolean).join(' - ');
}

function InlineSuggestion({
  item,
  textColor,
  isDarkTheme,
}: {
  item: EditableResumeSuggestion;
  textColor: string;
  isDarkTheme: boolean;
}) {
  const tone = isDarkTheme
    ? darkInlineToneByColorClass[item.colorClass]
    : inlineToneByColorClass[item.colorClass];
  const suggestionTextColor = isDarkTheme
    ? darkInlineToneByColorClass[item.colorClass].text
    : textColor;

  return (
    <View
      className="rounded-xl px-3 py-2 mt-2"
      style={{
        backgroundColor: tone.bg,
        borderColor: tone.border,
        borderWidth: 1,
      }}
    >
      <Text
        className="text-[11px] leading-5"
        style={{ color: suggestionTextColor }}
      >
        {item.text.startsWith('•') ? item.text : `• ${item.text}`}
      </Text>
    </View>
  );
}

export default function ResumeEditorScreen() {
  const session = getLatestEditableResumeSession();
  const { colors, theme } = useTheme();
  const { width: screenWidth, height: screenHeight } = useWindowDimensions();
  const [selectedIds, setSelectedIds] = useState<Set<string>>(
    new Set(session?.suggestions.map((item) => item.id) ?? [])
  );
  const [isGenerating, setIsGenerating] = useState(false);
  const [exportMessage, setExportMessage] = useState<string | null>(null);
  const [exportError, setExportError] = useState<string | null>(null);

  const slate = colors.slate ?? {};
  const isDarkTheme = theme === 'dark';
  const previewHeight = Math.min(Math.max(screenHeight * 0.44, 300), 500);
  const previewWidth = Math.min(screenWidth - 48, 420);
  const fileName = session?.name?.toLowerCase() || '';
  const isImage =
    session?.type?.startsWith('image/') ||
    fileName.endsWith('.png') ||
    fileName.endsWith('.jpg') ||
    fileName.endsWith('.jpeg') ||
    fileName.endsWith('.heic');
  const isPdf = session?.type === 'application/pdf' || fileName.endsWith('.pdf');
  const hasNativePdfPreview = Platform.OS === 'web' || !!NativePdf;

  const feedbackData: FeedbackData = useMemo(() => {
    if (!session?.feedback) return {};
    try {
      return JSON.parse(session.feedback);
    } catch {
      return {};
    }
  }, [session?.feedback]);

  const parsedResume = feedbackData.parsed_resume ?? {};
  const suggestions = useMemo(
    () => dedupeSuggestionList(session?.suggestions ?? []),
    [session?.suggestions]
  );
  const summarySuggestions = getSectionSuggestions(suggestions, selectedIds, 'summary');
  const experienceSuggestions = getSectionSuggestions(suggestions, selectedIds, 'experience');
  const projectSuggestions = getSectionSuggestions(suggestions, selectedIds, 'projects');
  const skillsSuggestions = getSectionSuggestions(suggestions, selectedIds, 'skills');
  const educationSuggestions = getSectionSuggestions(suggestions, selectedIds, 'education');
  const generalSuggestions = getSectionSuggestions(suggestions, selectedIds, 'general');

  const toggleSuggestion = (id: string) => {
    setSelectedIds((current) => {
      const next = new Set(current);
      if (next.has(id)) {
        next.delete(id);
      } else {
        next.add(id);
      }
      return next;
    });
  };

  const generateStyledDraft = () => {
    const run = async () => {
      if (!session?.uri || !session?.name || !session?.type) {
        setExportError('Latest local resume is unavailable. Upload a resume again to continue.');
        return;
      }

      const selectedSuggestions = suggestions
        .filter((item) => selectedIds.has(item.id))
        .map((item) => ({
          title: item.title,
          text: item.text,
          section: inferSuggestionSection(item),
        }));

      if (selectedSuggestions.length === 0) {
        setExportError('Select at least one suggestion to generate a styled draft.');
        return;
      }

      try {
        setIsGenerating(true);
        setExportError(null);
        setExportMessage(null);

        const formData = new FormData();
        if (Platform.OS === 'web') {
          if (
            !session.uri.startsWith('blob:') &&
            !session.uri.startsWith('data:') &&
            !session.uri.startsWith('http')
          ) {
            setExportError('Unsupported file source. Please re-upload and try again.');
            return;
          }
          const fileBlob = await fetch(session.uri).then((res) => res.blob());
          formData.append('file', fileBlob, session.name);
        } else {
          if (
            !session.uri.startsWith('file://') &&
            !session.uri.startsWith('content://') &&
            !session.uri.startsWith('http')
          ) {
            setExportError('Unsupported file source. Please re-upload and try again.');
            return;
          }
          formData.append('file', {
            uri: session.uri,
            name: session.name,
            type: session.type,
          } as any);
        }

        formData.append('suggestions', JSON.stringify(selectedSuggestions));
        formData.append('delivery', 'url');

        const response = await fetch(RENDER_STYLED_DRAFT_ENDPOINT, {
          method: 'POST',
          body: formData,
        });

        if (!response.ok) {
          const payload = await response.json().catch(() => ({}));
          const message =
            (payload && typeof payload.error === 'string' && payload.error) ||
            `Failed to generate draft (${response.status})`;
          setExportError(message);
          return;
        }

        const payload = await response.json().catch(() => ({}));
        const downloadUrl =
          payload && typeof payload.downloadUrl === 'string' ? payload.downloadUrl : '';
        if (!downloadUrl) {
          setExportError('Draft was generated but no download link was returned.');
          return;
        }

        if (Platform.OS === 'web') {
          const link = document.createElement('a');
          link.href = downloadUrl;
          link.target = '_blank';
          link.rel = 'noopener';
          link.download = session.name.replace(/\.[^.]+$/, '') + '-styled-draft.pdf';
          document.body.appendChild(link);
          link.click();
          link.remove();
        } else {
          const supported = await Linking.canOpenURL(downloadUrl);
          if (!supported) {
            setExportError('No app is available to open the generated styled draft.');
            return;
          }
          await Linking.openURL(downloadUrl);
        }

        setExportMessage('Styled draft generated. The original resume is preserved with selected suggestions stamped inline onto the first page.');
      } catch (error) {
        console.error('Styled draft generation failed:', error);
        setExportError('Unable to generate the styled draft right now.');
      } finally {
        setIsGenerating(false);
      }
    };

    void run();
  };

  if (!session || !session.uri || !session.name || !session.type) {
    return (
      <View
        className="flex-1 items-center justify-center px-8"
        style={{ backgroundColor: colors.background }}
      >
        <View
          className="w-20 h-20 rounded-full items-center justify-center mb-5"
          style={{ backgroundColor: colors.indigo[50] }}
        >
          <Ionicons name="create-outline" size={34} color={colors.indigo[600]} />
        </View>
        <Text className="text-xl font-bold" style={{ color: colors.text }}>
          No editable resume available
        </Text>
        <Text className="text-sm text-center mt-2" style={{ color: slate[500] }}>
          Upload and analyze a resume first. The editor currently works with the latest local file in this session.
        </Text>
        <TouchableOpacity
          className={uiPatterns.ctaButton}
          style={[{ backgroundColor: colors.tint }, platformStyles.shadowCardTint]}
          onPress={() => router.push('/(tabs)/upload')}
          activeOpacity={0.85}
        >
          <Text className="font-semibold text-white">Scan Resume</Text>
        </TouchableOpacity>
      </View>
    );
  }

  return (
    <ScrollView
      className="flex-1"
      style={{ backgroundColor: colors.background }}
      contentContainerStyle={{ paddingHorizontal: 24, paddingTop: 18, paddingBottom: 32 }}
      showsVerticalScrollIndicator={false}
    >
      <View className="mb-4">
        <Text className="text-3xl font-bold tracking-tight" style={{ color: colors.text }}>
          Resume Editor
        </Text>
        <Text className="text-sm mt-2 leading-5" style={{ color: slate[500] }}>
          Review the resume and refine which suggested edits appear inline.
        </Text>
      </View>

      <View
        className={`${uiPatterns.surfaceCard} mb-4`}
        style={[
          { backgroundColor: colors.card, borderColor: slate[100], borderWidth: 1 },
          platformStyles.shadowCardSubtle,
        ]}
      >
        <View className="mb-3">
          <Text className="text-base font-semibold" style={{ color: colors.text }}>
            Resume reference
          </Text>
        </View>

        {isImage ? (
          <View
            className="mb-3 rounded-xl overflow-hidden"
            style={{ height: previewHeight, backgroundColor: slate[50] ?? colors.surface }}
          >
            <Image
              source={{ uri: session.uri }}
              style={{
                width: '100%',
                height: previewHeight,
                resizeMode: 'contain',
              }}
            />
          </View>
        ) : isPdf ? (
          Platform.OS === 'web' ? (
            <View
              className="mb-3 rounded-xl overflow-hidden"
              style={{ height: previewHeight, backgroundColor: slate[50] ?? colors.surface }}
            >
              <iframe
                src={`${session.uri}#toolbar=1&navpanes=0&scrollbar=1`}
                style={{ width: '100%', height: '100%', border: 'none' }}
              />
            </View>
          ) : NativePdf ? (
            <View
              className="mb-3 rounded-xl overflow-hidden"
              style={{ height: previewHeight, backgroundColor: slate[50] ?? colors.surface }}
            >
              <NativePdf
                source={{ uri: session.uri, cache: true }}
                style={{ flex: 1, width: '100%', height: '100%' }}
                trustAllCerts={false}
                enablePaging={false}
                onError={(error: unknown) => {
                  console.error('PDF preview failed:', error);
                }}
              />
            </View>
          ) : (
            <View
              className="mb-3 rounded-xl p-4 flex-row items-center gap-3"
              style={{ backgroundColor: slate[50] ?? colors.surface }}
            >
              <View className="w-12 h-12 rounded-xl bg-indigo-100 items-center justify-center">
                <Ionicons name="document-text" size={24} color={colors.indigo[600]} />
              </View>
              <View className="flex-1">
                <Text className="text-sm font-semibold" style={{ color: colors.text }}>
                  {session.name}
                </Text>
                <Text className="text-xs mt-1" style={{ color: slate[500] }}>
                  Expo Go cannot render the PDF inline here. The structured inline preview below uses parsed resume sections to show where bullets belong.
                </Text>
              </View>
            </View>
          )
        ) : (
          <View
            className="mb-3 rounded-xl p-4"
            style={{ backgroundColor: slate[50] ?? colors.surface }}
          >
            <Text className="text-sm" style={{ color: colors.text }}>
              This file type is not previewable inline, but the structured preview is still available below.
            </Text>
          </View>
        )}

        <Text className="text-xs" style={{ color: slate[500] }}>{session.name}</Text>
      </View>

      <View
        className={`${uiPatterns.surfaceCard} mb-4`}
        style={[
          { backgroundColor: colors.card, borderColor: slate[100], borderWidth: 1 },
          platformStyles.shadowCardSubtle,
        ]}
      >
        <View className="mb-3">
          <Text className="text-base font-semibold" style={{ color: colors.text }}>
            Inline preview
          </Text>
        </View>

        <View
          className="rounded-[28px] overflow-hidden self-center"
          style={{
            width: previewWidth,
            backgroundColor: isDarkTheme ? colors.card : slate[50] ?? colors.surface,
            borderWidth: 1,
            borderColor: isDarkTheme ? slate[400] ?? slate[100] : slate[100],
          }}
        >
          <View className="px-5 py-5">
            <Text className="text-lg font-bold text-center mb-1" style={{ color: colors.text }}>
              {session.name.replace(/\.[^.]+$/, '')}
            </Text>
            <Text className="text-[11px] text-center mb-4" style={{ color: slate[500] }}>
              Parsed resume reconstruction
            </Text>

            <View
              className="mb-3"
              style={{
                borderBottomWidth: 1,
                borderBottomColor: isDarkTheme ? slate[400] ?? slate[100] : slate[100],
              }}
            />

            {(parsedResume.summary || summarySuggestions.length > 0) && (
              <View className="mb-4">
                <Text className="text-[11px] font-bold uppercase mb-2" style={{ color: slate[500] }}>
                  Summary
                </Text>
                {parsedResume.summary ? (
                  <Text className="text-xs leading-5" style={{ color: colors.text }}>
                    {parsedResume.summary}
                  </Text>
                ) : null}
                {summarySuggestions.map((item) => (
                  <InlineSuggestion
                    key={item.id}
                    item={item}
                    textColor={colors.text}
                    isDarkTheme={isDarkTheme}
                  />
                ))}
              </View>
            )}

            {((parsedResume.experience ?? []).length > 0 || experienceSuggestions.length > 0) && (
              <View className="mb-4">
                <Text className="text-[11px] font-bold uppercase mb-2" style={{ color: slate[500] }}>
                  Experience
                </Text>
                {(parsedResume.experience ?? []).map((item: ParsedResumeExperienceItem, index) => (
                  <View key={`exp-${index}`} className="mb-3">
                    <Text className="text-xs font-semibold" style={{ color: colors.text }}>
                      {[item.title, item.org].filter(Boolean).join(' • ') || 'Experience entry'}
                    </Text>
                    {(item.location || item.start_date?.source || item.end_date?.source || item.is_current != null) ? (
                      <Text className="text-[11px] mt-0.5 mb-1" style={{ color: slate[500] }}>
                        {[item.location, formatDateBits(item.start_date?.source, item.end_date?.source, item.is_current)].filter(Boolean).join(' • ')}
                      </Text>
                    ) : null}
                    {(item.bullets ?? []).slice(0, 3).map((bullet, bulletIndex) => (
                      <Text key={`${bullet}-${bulletIndex}`} className="text-[11px] leading-5 ml-2" style={{ color: colors.text }}>
                        • {bullet}
                      </Text>
                    ))}
                    {index === 0 &&
                      experienceSuggestions.map((suggestion) => (
                        <InlineSuggestion
                          key={suggestion.id}
                          item={suggestion}
                          textColor={colors.text}
                          isDarkTheme={isDarkTheme}
                        />
                      ))}
                  </View>
                ))}
                {(parsedResume.experience ?? []).length === 0 &&
                  experienceSuggestions.map((suggestion) => (
                    <InlineSuggestion
                      key={suggestion.id}
                      item={suggestion}
                      textColor={colors.text}
                      isDarkTheme={isDarkTheme}
                    />
                  ))}
              </View>
            )}

            {((parsedResume.projects ?? []).length > 0 || projectSuggestions.length > 0) && (
              <View className="mb-4">
                <Text className="text-[11px] font-bold uppercase mb-2" style={{ color: slate[500] }}>
                  Projects
                </Text>
                {(parsedResume.projects ?? []).map((item: ParsedResumeProjectItem, index) => (
                  <View key={`proj-${index}`} className="mb-3">
                    <Text className="text-xs font-semibold" style={{ color: colors.text }}>
                      {item.name || 'Project'}
                    </Text>
                    {(item.bullets ?? []).slice(0, 2).map((bullet, bulletIndex) => (
                      <Text key={`${bullet}-${bulletIndex}`} className="text-[11px] leading-5 ml-2" style={{ color: colors.text }}>
                        • {bullet}
                      </Text>
                    ))}
                    {index === 0 &&
                      projectSuggestions.map((suggestion) => (
                        <InlineSuggestion
                          key={suggestion.id}
                          item={suggestion}
                          textColor={colors.text}
                          isDarkTheme={isDarkTheme}
                        />
                      ))}
                  </View>
                ))}
                {(parsedResume.projects ?? []).length === 0 &&
                  projectSuggestions.map((suggestion) => (
                    <InlineSuggestion
                      key={suggestion.id}
                      item={suggestion}
                      textColor={colors.text}
                      isDarkTheme={isDarkTheme}
                    />
                  ))}
              </View>
            )}

            {((parsedResume.skills ?? []).length > 0 || skillsSuggestions.length > 0) && (
              <View className="mb-4">
                <Text className="text-[11px] font-bold uppercase mb-2" style={{ color: slate[500] }}>
                  Skills
                </Text>
                {(parsedResume.skills ?? []).map((item: ParsedResumeSkillItem, index) => (
                  <Text key={`skill-${index}`} className="text-[11px] leading-5 mb-1" style={{ color: colors.text }}>
                    <Text className="font-semibold">{item.category || 'Skills'}: </Text>
                    {(item.skills ?? []).join(', ')}
                  </Text>
                ))}
                {skillsSuggestions.map((suggestion) => (
                  <InlineSuggestion
                    key={suggestion.id}
                    item={suggestion}
                    textColor={colors.text}
                    isDarkTheme={isDarkTheme}
                  />
                ))}
              </View>
            )}

            {((parsedResume.education ?? []).length > 0 || educationSuggestions.length > 0) && (
              <View className="mb-4">
                <Text className="text-[11px] font-bold uppercase mb-2" style={{ color: slate[500] }}>
                  Education
                </Text>
                {(parsedResume.education ?? []).map((item: ParsedResumeEducationItem, index) => (
                  <View key={`edu-${index}`} className="mb-2">
                    <Text className="text-xs font-semibold" style={{ color: colors.text }}>
                      {[item.school, item.degree, item.field].filter(Boolean).join(' • ') || 'Education'}
                    </Text>
                    {(item.details ?? []).slice(0, 2).map((detail, detailIndex) => (
                      <Text key={`${detail}-${detailIndex}`} className="text-[11px] leading-5 ml-2" style={{ color: colors.text }}>
                        • {detail}
                      </Text>
                    ))}
                  </View>
                ))}
                {educationSuggestions.map((suggestion) => (
                  <InlineSuggestion
                    key={suggestion.id}
                    item={suggestion}
                    textColor={colors.text}
                    isDarkTheme={isDarkTheme}
                  />
                ))}
              </View>
            )}

            {generalSuggestions.length > 0 && (
              <View className="mb-1">
                <Text className="text-[11px] font-bold uppercase mb-2" style={{ color: slate[500] }}>
                  Additional notes
                </Text>
                {generalSuggestions.map((suggestion) => (
                  <InlineSuggestion
                    key={suggestion.id}
                    item={suggestion}
                    textColor={colors.text}
                    isDarkTheme={isDarkTheme}
                  />
                ))}
              </View>
            )}
          </View>
        </View>

        {!hasNativePdfPreview && isPdf ? (
          <Text className="text-xs mt-3" style={{ color: slate[500] }}>
            This is still a section-accurate reconstruction, not a pixel-perfect PDF canvas. It should be much closer to the right reading position than the old floating overlay approach.
          </Text>
        ) : null}
      </View>

      <View className="mb-4">
        <Text className="text-lg font-bold mb-3" style={{ color: colors.text }}>
          Suggestions
        </Text>
        {suggestions.map((item) => {
          const active = selectedIds.has(item.id);
          const iconBg = iconBgByColorClass[item.colorClass];

          return (
            <TouchableOpacity
              key={item.id}
              activeOpacity={0.85}
              onPress={() => toggleSuggestion(item.id)}
            >
              <View
                className={`${uiPatterns.surfaceCard} mb-3`}
                style={[
                  {
                    backgroundColor: colors.card,
                    borderWidth: active ? 2 : 0,
                    borderColor: active ? '#16A34A' : 'transparent',
                  },
                  platformStyles.shadowCardSubtle,
                ]}
              >
                <View className="flex-row items-center">
                  <View className={`${uiPatterns.iconTile} mr-3`} style={{ backgroundColor: iconBg }}>
                    <Ionicons
                      name={
                        item.iconType === 'warning'
                          ? 'warning'
                          : item.iconType === 'bulb'
                            ? 'bulb-outline'
                            : 'create-outline'
                      }
                      size={18}
                      color="#1a1a1a"
                    />
                  </View>
                  <View className="flex-1">
                    <Text className="text-sm font-semibold" style={{ color: colors.text }}>
                      {item.title}
                    </Text>
                    <Text
                      className="text-xs mt-1"
                      style={{ color: slate[500] }}
                    >
                      {item.text}
                    </Text>
                  </View>
                  <View
                    className="w-6 h-6 rounded-full items-center justify-center"
                    style={{
                      backgroundColor: active ? '#DCFCE7' : slate[50] ?? colors.surface,
                      borderWidth: active ? 0 : 1,
                      borderColor: slate[100],
                    }}
                  >
                    {active ? (
                      <Ionicons name="checkmark" size={14} color="#16A34A" />
                    ) : null}
                  </View>
                </View>
              </View>
            </TouchableOpacity>
          );
        })}
      </View>

      {exportError ? (
        <Text className="text-xs mb-2" style={{ color: '#B91C1C' }}>
          {exportError}
        </Text>
      ) : null}
      {exportMessage ? (
        <Text className="text-xs mb-2" style={{ color: '#166534' }}>
          {exportMessage}
        </Text>
      ) : null}

      <TouchableOpacity
        className={uiPatterns.ctaButtonInline}
        style={{
          backgroundColor:
            isGenerating || selectedIds.size === 0 ? '#93C5FD' : colors.tint,
        }}
        onPress={generateStyledDraft}
        disabled={isGenerating || selectedIds.size === 0}
        activeOpacity={0.85}
      >
        {isGenerating ? (
          <ActivityIndicator size="small" color="#fff" />
        ) : (
          <Text className="text-white font-semibold">Preview PDF</Text>
        )}
      </TouchableOpacity>
    </ScrollView>
  );
}
