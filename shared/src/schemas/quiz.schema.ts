import { z } from "zod";
import { ANSWER_OPTIONS_COUNT, MAX_NICKNAME_LENGTH, MIN_NICKNAME_LENGTH } from "../constants.js";

export const questionSchema = z.object({
  text: z.string().min(1).max(500),
  options: z.tuple([
    z.string().min(1).max(200),
    z.string().min(1).max(200),
    z.string().min(1).max(200),
    z.string().min(1).max(200),
  ]),
  correctIndex: z.number().int().min(0).max(ANSWER_OPTIONS_COUNT - 1),
  timeLimit: z.number().int().min(5).max(120).default(20),
});

export const createQuizSchema = z.object({
  title: z.string().min(1).max(200),
  questions: z.array(questionSchema).min(1).max(50),
});

export const joinGameSchema = z.object({
  pin: z.string().length(6).regex(/^\d+$/),
  nickname: z.string().min(MIN_NICKNAME_LENGTH).max(MAX_NICKNAME_LENGTH).trim(),
});

export const answerSchema = z.object({
  questionIndex: z.number().int().min(0),
  answerIndex: z.number().int().min(0).max(ANSWER_OPTIONS_COUNT - 1),
});

export type CreateQuizInput = z.infer<typeof createQuizSchema>;
export type JoinGameInput = z.infer<typeof joinGameSchema>;
export type AnswerInput = z.infer<typeof answerSchema>;
