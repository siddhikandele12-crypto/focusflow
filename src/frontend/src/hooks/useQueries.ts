import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type { Variant_low_high_medium } from "../backend.d";
import { useActor } from "./useActor";

export function useHabits() {
  const { actor, isFetching } = useActor();
  return useQuery({
    queryKey: ["habits"],
    queryFn: async () => {
      if (!actor) return [];
      return actor.getHabits();
    },
    enabled: !!actor && !isFetching,
  });
}

export function useCreateHabit() {
  const { actor } = useActor();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ name, icon }: { name: string; icon: string }) => {
      if (!actor) throw new Error("No actor");
      return actor.createHabit(name, icon);
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["habits"] }),
  });
}

export function useToggleHabit() {
  const { actor } = useActor();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (habitId: bigint) => {
      if (!actor) throw new Error("No actor");
      return actor.toggleHabitCompletion(habitId);
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["habits"] }),
  });
}

export function useDeleteHabit() {
  const { actor } = useActor();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (habitId: bigint) => {
      if (!actor) throw new Error("No actor");
      return actor.deleteHabit(habitId);
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["habits"] }),
  });
}

export function useTodos() {
  const { actor, isFetching } = useActor();
  return useQuery({
    queryKey: ["todos"],
    queryFn: async () => {
      if (!actor) return [];
      return actor.getTodos();
    },
    enabled: !!actor && !isFetching,
  });
}

export function useCreateTodo() {
  const { actor } = useActor();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({
      title,
      priority,
    }: { title: string; priority: Variant_low_high_medium }) => {
      if (!actor) throw new Error("No actor");
      return actor.createTodo(title, priority, null);
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["todos"] }),
  });
}

export function useToggleTodo() {
  const { actor } = useActor();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (todoId: bigint) => {
      if (!actor) throw new Error("No actor");
      return actor.toggleTodoCompletion(todoId);
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["todos"] }),
  });
}

export function useDeleteTodo() {
  const { actor } = useActor();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (todoId: bigint) => {
      if (!actor) throw new Error("No actor");
      return actor.deleteTodo(todoId);
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["todos"] }),
  });
}

export function useWeeklyTasks() {
  const { actor, isFetching } = useActor();
  return useQuery({
    queryKey: ["weeklyTasks"],
    queryFn: async () => {
      if (!actor) return [];
      return actor.getWeeklyTasks();
    },
    enabled: !!actor && !isFetching,
  });
}

export function useAddWeeklyTask() {
  const { actor } = useActor();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({
      dayOfWeek,
      title,
      time,
    }: { dayOfWeek: bigint; title: string; time: string }) => {
      if (!actor) throw new Error("No actor");
      return actor.addWeeklyTask(dayOfWeek, title, time);
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["weeklyTasks"] }),
  });
}

export function useDeleteWeeklyTask() {
  const { actor } = useActor();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (taskId: bigint) => {
      if (!actor) throw new Error("No actor");
      return actor.deleteWeeklyTask(taskId);
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["weeklyTasks"] }),
  });
}

export function usePomodoroSettings() {
  const { actor, isFetching } = useActor();
  return useQuery({
    queryKey: ["pomodoroSettings"],
    queryFn: async () => {
      if (!actor)
        return {
          workMinutes: 25n,
          shortBreakMinutes: 5n,
          longBreakMinutes: 15n,
        };
      return actor.getPomodoroSettings();
    },
    enabled: !!actor && !isFetching,
  });
}

export function useSavePomodoroSettings() {
  const { actor } = useActor();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (settings: {
      workMinutes: bigint;
      shortBreakMinutes: bigint;
      longBreakMinutes: bigint;
    }) => {
      if (!actor) throw new Error("No actor");
      return actor.savePomodoroSettings(settings);
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["pomodoroSettings"] }),
  });
}

export function useCreateRoom() {
  const { actor } = useActor();
  return useMutation({
    mutationFn: async () => {
      if (!actor) throw new Error("No actor");
      return actor.createRoom();
    },
  });
}

export function useJoinRoom() {
  const { actor } = useActor();
  return useMutation({
    mutationFn: async (roomCode: string) => {
      if (!actor) throw new Error("No actor");
      return actor.joinRoom(roomCode);
    },
  });
}

export function useLeaveRoom() {
  const { actor } = useActor();
  return useMutation({
    mutationFn: async (roomCode: string) => {
      if (!actor) throw new Error("No actor");
      return actor.leaveRoom(roomCode);
    },
  });
}

export function useSetOffer() {
  const { actor } = useActor();
  return useMutation({
    mutationFn: async ({
      roomCode,
      offer,
    }: { roomCode: string; offer: string }) => {
      if (!actor) throw new Error("No actor");
      return actor.setOffer(roomCode, offer);
    },
  });
}

export function useSetAnswer() {
  const { actor } = useActor();
  return useMutation({
    mutationFn: async ({
      roomCode,
      answer,
    }: { roomCode: string; answer: string }) => {
      if (!actor) throw new Error("No actor");
      return actor.setAnswer(roomCode, answer);
    },
  });
}

export function useAddIceCandidate() {
  const { actor } = useActor();
  return useMutation({
    mutationFn: async ({
      roomCode,
      candidate,
    }: {
      roomCode: string;
      candidate: { candidate: string; sdpMid?: string; sdpMLineIndex?: bigint };
    }) => {
      if (!actor) throw new Error("No actor");
      return actor.addIceCandidate(roomCode, candidate);
    },
  });
}

export function useGetRoomState(roomCode: string | null, enabled: boolean) {
  const { actor, isFetching } = useActor();
  return useQuery({
    queryKey: ["roomState", roomCode],
    queryFn: async () => {
      if (!actor || !roomCode) return null;
      return actor.getRoomState(roomCode);
    },
    enabled: !!actor && !isFetching && !!roomCode && enabled,
    refetchInterval: enabled ? 2000 : false,
  });
}
