import type { Principal } from "@icp-sdk/core/principal";
export interface Some<T> {
    __kind__: "Some";
    value: T;
}
export interface None {
    __kind__: "None";
}
export type Option<T> = Some<T> | None;
export interface RoomState {
    creator: Principal;
    createdAt: bigint;
    participantAnswer?: string;
    creatorIceCandidates: Array<IceCandidate>;
    participantIceCandidates: Array<IceCandidate>;
    participant?: Principal;
    creatorAnswer?: string;
    participantOffer?: string;
    roomCode: RoomCode;
    creatorOffer?: string;
}
export interface IceCandidate {
    candidate: string;
    sdpMid?: string;
    sdpMLineIndex?: bigint;
}
export interface PomodoroSettings {
    workMinutes: bigint;
    longBreakMinutes: bigint;
    shortBreakMinutes: bigint;
}
export type TaskId = bigint;
export interface WeeklyTask {
    id: TaskId;
    title: string;
    dayOfWeek: bigint;
    time: string;
    user: Principal;
}
export type RoomCode = string;
export type HabitId = bigint;
export interface Habit {
    id: bigint;
    streak: bigint;
    icon: string;
    name: string;
    createdAt: bigint;
    user: Principal;
    isCompletedToday: boolean;
}
export interface Todo {
    id: TodoId;
    title: string;
    isCompleted: boolean;
    createdAt: bigint;
    user: Principal;
    dueDate?: bigint;
    priority: Variant_low_high_medium;
}
export interface UserProfile {
    name: string;
}
export type TodoId = bigint;
export enum UserRole {
    admin = "admin",
    user = "user",
    guest = "guest"
}
export enum Variant_low_high_medium {
    low = "low",
    high = "high",
    medium = "medium"
}
export interface backendInterface {
    addIceCandidate(roomCode: RoomCode, candidate: IceCandidate): Promise<void>;
    addWeeklyTask(dayOfWeek: bigint, title: string, time: string): Promise<TaskId>;
    assignCallerUserRole(user: Principal, role: UserRole): Promise<void>;
    createHabit(name: string, icon: string): Promise<HabitId>;
    createRoom(): Promise<RoomCode>;
    createTodo(title: string, priority: Variant_low_high_medium, dueDate: bigint | null): Promise<TodoId>;
    deleteHabit(habitId: HabitId): Promise<void>;
    deleteTodo(todoId: TodoId): Promise<void>;
    deleteWeeklyTask(taskId: TaskId): Promise<void>;
    getCallerUserProfile(): Promise<UserProfile | null>;
    getCallerUserRole(): Promise<UserRole>;
    getHabits(): Promise<Array<Habit>>;
    getPomodoroSettings(): Promise<PomodoroSettings>;
    getRoomState(roomCode: RoomCode): Promise<RoomState | null>;
    getTodos(): Promise<Array<Todo>>;
    getUserProfile(user: Principal): Promise<UserProfile | null>;
    getWeeklyTasks(): Promise<Array<WeeklyTask>>;
    isCallerAdmin(): Promise<boolean>;
    joinRoom(roomCode: RoomCode): Promise<void>;
    leaveRoom(roomCode: RoomCode): Promise<void>;
    saveCallerUserProfile(profile: UserProfile): Promise<void>;
    savePomodoroSettings(settings: PomodoroSettings): Promise<void>;
    setAnswer(roomCode: RoomCode, answer: string): Promise<void>;
    setOffer(roomCode: RoomCode, offer: string): Promise<void>;
    toggleHabitCompletion(habitId: HabitId): Promise<void>;
    toggleTodoCompletion(todoId: TodoId): Promise<void>;
}
