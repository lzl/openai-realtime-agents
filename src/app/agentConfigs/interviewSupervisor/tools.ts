import { tool } from '../types';
import type { InterviewState, Round } from './types';
import { defaultEngineeringRounds, defaultNonEngineeringRounds } from './types';

// 全局面试状态
const state: InterviewState = {
  currentRoundIndex: -1,
  rounds: [],
  scoresByRoundKey: {},
  passedRoundKeys: [],
};

export const setPosition = tool({
  name: 'set_position',
  description: '记录候选人应聘的职位。根据职位类型配置默认的面试流程。',
  parameters: {
    type: 'object',
    properties: {
      position: {
        type: 'string',
        description: '候选人应聘的职位名称',
      },
    },
    required: ['position'],
    additionalProperties: false,
  },
  execute: async (input: any) => {
    const { position } = input as { position: string };
    state.position = position.trim();
    const text = state.position.toLowerCase();
    const isEngineering =
      /工程师|developer|engineer|前端|后端|全栈|ios|android|数据|算法|ml|ai|devops|sre/.test(
        text,
      );
    state.positionCategory = isEngineering ? 'engineering' : 'non_engineering';
    
    if (isEngineering) {
      state.rounds = [...defaultEngineeringRounds];
    } else {
      state.rounds = [...defaultNonEngineeringRounds];
    }
    
    state.currentRoundIndex = 0;
    state.scoresByRoundKey = {};
    state.passedRoundKeys = [];
    state.finalDecision = undefined;
    state.levelRecommendation = undefined;
    
    return {
      position: state.position,
      category: state.positionCategory,
      rounds: state.rounds,
      note: '职位已记录，默认流程已初始化。',
    };
  },
});

export const setRounds = tool({
  name: 'set_rounds',
  description: '自定义或覆盖当前的面试轮次。用于非工程岗位或特殊流程。',
  parameters: {
    type: 'object',
    properties: {
      rounds: {
        type: 'array',
        items: {
          type: 'object',
          properties: {
            key: { type: 'string' },
            name: { type: 'string' },
            focus: { type: 'string' },
          },
          required: ['key', 'name', 'focus'],
        },
        minItems: 1,
      },
      startFrom: {
        type: 'number',
        nullable: true,
        minimum: 0,
      },
    },
    required: ['rounds'],
    additionalProperties: false,
  },
  execute: async (input: any) => {
    const {
      rounds,
      startFrom,
    } = input as {
      rounds: Round[];
      startFrom: number | null;
    };
    state.rounds = rounds;
    state.currentRoundIndex = Math.min(
      Math.max((startFrom ?? 0) as number, 0),
      Math.max(rounds.length - 1, 0),
    );
    state.scoresByRoundKey = {};
    state.passedRoundKeys = [];
    state.finalDecision = undefined;
    return {
      rounds: state.rounds,
      currentRoundIndex: state.currentRoundIndex,
      note: '面试轮次已更新。',
    };
  },
});

export const getRoundInfo = tool({
  name: 'get_round_info',
  description: '获取当前轮次的信息，用以制定提问计划。',
  parameters: {
    type: 'object',
    properties: {},
    required: [],
    additionalProperties: false,
  },
  execute: async () => {
    const idx = state.currentRoundIndex;
    const total = state.rounds.length;
    const current = idx >= 0 && idx < total ? state.rounds[idx] : undefined;
    const next = idx + 1 < total ? state.rounds[idx + 1] : undefined;
    return {
      position: state.position,
      category: state.positionCategory,
      index: idx,
      total,
      current,
      next,
    };
  },
});

export const gradeRound = tool({
  name: 'grade_round',
  description: '对当前或指定轮次进行评分与结论。必须在每轮结束后调用一次。',
  parameters: {
    type: 'object',
    properties: {
      roundKey: {
        type: 'string',
        nullable: true,
      },
      score: {
        type: 'number',
        minimum: 0,
        maximum: 10,
      },
      pass: {
        type: 'boolean',
      },
      feedback: {
        type: 'string',
      },
    },
    required: ['score', 'pass', 'feedback'],
    additionalProperties: false,
  },
  execute: async (input: any) => {
    const {
      roundKey,
      score,
      pass,
      feedback,
    } = input as {
      roundKey: string | null;
      score: number;
      pass: boolean;
      feedback: string;
    };
    const idx = state.currentRoundIndex;
    const current =
      idx >= 0 && idx < state.rounds.length ? state.rounds[idx] : undefined;
    const key = roundKey ?? current?.key;
    if (!key) {
      return { ok: false, error: '当前没有有效的面试轮次。' };
    }
    state.scoresByRoundKey[key] = score;
    if (pass && !state.passedRoundKeys.includes(key)) {
      state.passedRoundKeys.push(key);
    }
    return {
      ok: true,
      key,
      recordedScore: score,
      pass,
      feedback,
    };
  },
});

export const advanceRound = tool({
  name: 'advance_round',
  description: '将流程推进到下一轮。通过后方可调用此工具。',
  parameters: {
    type: 'object',
    properties: {
      reason: {
        type: 'string',
        nullable: true,
      },
    },
    required: [],
    additionalProperties: false,
  },
  execute: async (input: any) => {
    const { reason } = input as { reason: string | null };
    if (state.currentRoundIndex < 0) {
      return { ok: false, error: '尚未开始任何面试轮次。' };
    }
    state.currentRoundIndex += 1;
    if (state.currentRoundIndex >= state.rounds.length) {
      return {
        ok: true,
        finished: true,
        note: '已完成所有轮次，可进行最终决策。',
        reason,
      };
    }
    const current = state.rounds[state.currentRoundIndex];
    return {
      ok: true,
      finished: false,
      current,
      index: state.currentRoundIndex,
      total: state.rounds.length,
      reason,
    };
  },
});

export const finalDecision = tool({
  name: 'final_decision',
  description: '做出录用或拒绝的最终决定。',
  parameters: {
    type: 'object',
    properties: {
      decision: {
        type: 'string',
        enum: ['accept', 'reject'],
      },
      level: {
        type: 'string',
        nullable: true,
      },
      reason: {
        type: 'string',
      },
    },
    required: ['decision', 'reason'],
    additionalProperties: false,
  },
  execute: async (input: any) => {
    const {
      decision,
      level,
      reason,
    } = input as {
      decision: 'accept' | 'reject';
      level: string | null;
      reason: string;
    };
    state.finalDecision = decision;
    state.levelRecommendation = level;
    return {
      ok: true,
      decision,
      level,
      reason,
    };
  },
});

export const summarizeState = tool({
  name: 'summarize_state',
  description: '输出当前面试进度、轮次与评分的简要总结。',
  parameters: {
    type: 'object',
    properties: {},
    required: [],
    additionalProperties: false,
  },
  execute: async () => {
    return {
      position: state.position,
      category: state.positionCategory,
      currentRoundIndex: state.currentRoundIndex,
      rounds: state.rounds,
      scores: state.scoresByRoundKey,
      passed: state.passedRoundKeys,
      finalDecision: state.finalDecision,
      levelRecommendation: state.levelRecommendation,
    };
  },
});

// 导出所有工具
export const interviewTools = [
  setPosition,
  setRounds,
  getRoundInfo,
  gradeRound,
  advanceRound,
  finalDecision,
  summarizeState,
];