// 체형 정적평가 항목 정의 — 정면/측면/후면 관찰 항목과 4단계 판정 등급
// 매번 자유 입력하는 대신 드롭다운으로 고정해 이후 변화 추이를 항목별로 비교하기 쉽게 합니다.

export type AssessmentView = 'front' | 'side' | 'back';

export const ASSESSMENT_VIEW_LABEL: Record<AssessmentView, string> = {
  front: '정면',
  side: '측면',
  back: '후면',
};

export const ASSESSMENT_VIEWS: AssessmentView[] = ['front', 'side', 'back'];

export const ASSESSMENT_LEVELS = ['정상', '경도', '중등도', '심함'] as const;
export type AssessmentLevel = (typeof ASSESSMENT_LEVELS)[number];

export interface AssessmentItemDef {
  key: string;
  label: string;
}

export const STATIC_ASSESSMENT_ITEMS: Record<AssessmentView, AssessmentItemDef[]> = {
  front: [
    { key: 'shoulderHeight', label: '좌우 어깨높이' },
    { key: 'pelvicHeight', label: '좌우 골반높이' },
    { key: 'kneeAlignment', label: '무릎 정렬' },
    { key: 'footAlignment', label: '발 정렬' },
  ],
  side: [
    { key: 'forwardHead', label: '머리 전방 돌출' },
    { key: 'roundShoulder', label: '라운드숄더' },
    { key: 'anteriorPelvicTilt', label: '골반 전방 경사' },
    { key: 'posteriorPelvicTilt', label: '골반 후방 경사' },
    { key: 'lumbarLordosis', label: '요추전만' },
    { key: 'thoracicKyphosis', label: '흉추후만' },
  ],
  back: [
    { key: 'scoliosis', label: '척추측만' },
    { key: 'scapularPosition', label: '견갑골 위치' },
  ],
};

export interface StaticAssessmentEntry {
  view: AssessmentView;
  key: string;
  level: AssessmentLevel;
  memo?: string | null;
}

export const LEVEL_BADGE_CLASS: Record<AssessmentLevel, string> = {
  정상: 'bg-muted text-muted-foreground',
  경도: 'bg-amber-100 text-amber-700 dark:bg-amber-950 dark:text-amber-400',
  중등도: 'bg-orange-100 text-orange-700 dark:bg-orange-950 dark:text-orange-400',
  심함: 'bg-red-100 text-red-700 dark:bg-red-950 dark:text-red-400',
};

// 회원 프로필/시퀀스 편집 화면의 "금기 질환" 필터와 연동되는 자주 쓰이는 태그 예시
export const COMMON_CONDITION_SUGGESTIONS = [
  '허리디스크',
  '척추측만증',
  '무릎관절염',
  '오십견',
  '거북목',
  '라운드숄더',
  '골반 불균형',
  '족저근막염',
];
