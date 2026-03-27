import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Check, Flame, Plus, Trash2 } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { useState } from "react";
import {
  useCreateHabit,
  useDeleteHabit,
  useHabits,
  useToggleHabit,
} from "../hooks/useQueries";

const HABIT_ICONS = ["🧘", "🏃", "📚", "💪", "🥗", "💧", "🌙", "✍️"];

export function HabitTracker() {
  const { data: habits = [], isLoading } = useHabits();
  const createHabit = useCreateHabit();
  const toggleHabit = useToggleHabit();
  const deleteHabit = useDeleteHabit();

  const [newName, setNewName] = useState("");
  const [selectedIcon, setSelectedIcon] = useState("🧘");
  const [showAdd, setShowAdd] = useState(false);

  const handleAdd = () => {
    if (!newName.trim()) return;
    createHabit.mutate(
      { name: newName.trim(), icon: selectedIcon },
      {
        onSuccess: () => {
          setNewName("");
          setShowAdd(false);
        },
      },
    );
  };

  return (
    <div className="flex flex-col gap-3">
      {isLoading && (
        <div
          className="text-muted-foreground text-sm"
          data-ocid="habits.loading_state"
        >
          Loading habits...
        </div>
      )}

      <AnimatePresence>
        {habits.length === 0 && !isLoading && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="text-muted-foreground text-sm py-4 text-center"
            data-ocid="habits.empty_state"
          >
            No habits yet. Add your first habit!
          </motion.div>
        )}

        {habits.map((habit, idx) => (
          <motion.div
            key={habit.id.toString()}
            initial={{ opacity: 0, x: -10 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: 10 }}
            transition={{ delay: idx * 0.05 }}
            className="flex items-center gap-3 p-3 rounded-lg bg-muted/30 border border-border hover:border-teal/40 transition-colors"
            data-ocid={`habits.item.${idx + 1}`}
          >
            <span className="text-xl">{habit.icon}</span>
            <div className="flex-1 min-w-0">
              <p className="text-sm font-medium text-foreground truncate">
                {habit.name}
              </p>
              <div className="flex items-center gap-1 mt-0.5">
                <Flame className="w-3 h-3 text-priority-high" />
                <span className="text-xs text-muted-foreground">
                  {habit.streak.toString()} day streak
                </span>
              </div>
            </div>
            <button
              type="button"
              onClick={() => toggleHabit.mutate(habit.id)}
              className={`w-7 h-7 rounded-full flex items-center justify-center border-2 transition-all ${
                habit.isCompletedToday
                  ? "bg-teal border-teal text-primary-foreground"
                  : "border-border hover:border-teal"
              }`}
              data-ocid={`habits.checkbox.${idx + 1}`}
            >
              {habit.isCompletedToday && <Check className="w-3.5 h-3.5" />}
            </button>
            <button
              type="button"
              onClick={() => deleteHabit.mutate(habit.id)}
              className="text-muted-foreground hover:text-destructive transition-colors"
              data-ocid={`habits.delete_button.${idx + 1}`}
            >
              <Trash2 className="w-3.5 h-3.5" />
            </button>
          </motion.div>
        ))}
      </AnimatePresence>

      {showAdd && (
        <motion.div
          initial={{ opacity: 0, y: -8 }}
          animate={{ opacity: 1, y: 0 }}
          className="flex flex-col gap-2 p-3 rounded-lg border border-teal/40 bg-muted/20"
        >
          <div className="flex gap-2 flex-wrap">
            {HABIT_ICONS.map((icon) => (
              <button
                key={icon}
                type="button"
                onClick={() => setSelectedIcon(icon)}
                className={`text-lg p-1 rounded transition-colors ${
                  selectedIcon === icon
                    ? "bg-teal/20 ring-1 ring-teal"
                    : "hover:bg-muted"
                }`}
              >
                {icon}
              </button>
            ))}
          </div>
          <div className="flex gap-2">
            <Input
              placeholder="Habit name..."
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && handleAdd()}
              className="flex-1 h-8 text-sm bg-muted/30 border-border"
              data-ocid="habits.input"
            />
            <Button
              size="sm"
              onClick={handleAdd}
              disabled={createHabit.isPending}
              className="bg-teal text-primary-foreground hover:opacity-90 h-8"
              data-ocid="habits.submit_button"
            >
              Add
            </Button>
            <Button
              size="sm"
              variant="ghost"
              onClick={() => setShowAdd(false)}
              className="h-8"
              data-ocid="habits.cancel_button"
            >
              Cancel
            </Button>
          </div>
        </motion.div>
      )}

      {!showAdd && (
        <Button
          variant="ghost"
          size="sm"
          onClick={() => setShowAdd(true)}
          className="text-teal hover:text-teal hover:bg-teal/10 self-start"
          data-ocid="habits.open_modal_button"
        >
          <Plus className="w-4 h-4 mr-1" /> Add Habit
        </Button>
      )}
    </div>
  );
}
