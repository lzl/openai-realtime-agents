export type Round = {
  key: string;
  name: string;
  focus: string;
};

export type InterviewState = {
  position?: string;
  positionCategory?: 'engineering' | 'non_engineering';
  currentRoundIndex: number;
  rounds: Round[];
  scoresByRoundKey: Record<string, number>;
  passedRoundKeys: string[];
  finalDecision?: 'accept' | 'reject';
  levelRecommendation?: string | null;
};

export const defaultEngineeringRounds: Round[] = [
  {
    key: 'tech1',
    name: '技术一面',
    focus: '计算机基础、数据结构与代码能力。',
  },
  {
    key: 'tech2',
    name: '技术二面',
    focus: '问题求解、系统设计或实战编码。',
  },
  {
    key: 'manager',
    name: '主管三面',
    focus: '过往经验、项目影响、领导力与团队协作。',
  },
  {
    key: 'final',
    name: '老板终面',
    focus: '动机、价值观与文化契合度。',
  },
];

export const defaultNonEngineeringRounds: Round[] = [
  {
    key: 'domain',
    name: '专业能力面',
    focus: '岗位相关知识与案例分析。',
  },
  {
    key: 'collab',
    name: '协作沟通面',
    focus: '跨团队协作、沟通表达与冲突处理。',
  },
  {
    key: 'values',
    name: '价值观面',
    focus: '动机、价值观与文化匹配。',
  },
];