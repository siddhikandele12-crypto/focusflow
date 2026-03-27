import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Plus, Trash2 } from "lucide-react";
import { motion } from "motion/react";
import { useState } from "react";
import {
  useAddWeeklyTask,
  useDeleteWeeklyTask,
  useWeeklyTasks,
} from "../hooks/useQueries";

const DAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

export function WeeklyPlanner() {
  const { data: tasks = [] } = useWeeklyTasks();
  const addTask = useAddWeeklyTask();
  const deleteTask = useDeleteWeeklyTask();

  const [dialogOpen, setDialogOpen] = useState(false);
  const [selectedDay, setSelectedDay] = useState(0);
  const [title, setTitle] = useState("");
  const [time, setTime] = useState("09:00");

  const handleAdd = () => {
    if (!title.trim()) return;
    addTask.mutate(
      { dayOfWeek: BigInt(selectedDay), title: title.trim(), time },
      {
        onSuccess: () => {
          setTitle("");
          setDialogOpen(false);
        },
      },
    );
  };

  const openDialog = (dayIdx: number) => {
    setSelectedDay(dayIdx);
    setTitle("");
    setDialogOpen(true);
  };

  return (
    <div className="flex flex-col gap-2 h-full">
      <div className="grid grid-cols-7 gap-1">
        {DAYS.map((day, idx) => (
          <div key={day} className="flex flex-col gap-1">
            <div className="text-center">
              <span className="text-xs font-semibold text-muted-foreground">
                {day}
              </span>
            </div>
            <div className="min-h-[80px] rounded-lg bg-muted/20 border border-border p-1 flex flex-col gap-1">
              {tasks
                .filter((t) => Number(t.dayOfWeek) === idx)
                .map((task, tidx) => (
                  <motion.div
                    key={task.id.toString()}
                    initial={{ opacity: 0, scale: 0.9 }}
                    animate={{ opacity: 1, scale: 1 }}
                    className="group relative rounded bg-teal/20 border border-teal/30 px-1.5 py-0.5"
                    data-ocid={`planner.item.${tidx + 1}`}
                  >
                    <p className="text-xs text-teal font-medium leading-tight truncate">
                      {task.title}
                    </p>
                    {task.time && (
                      <p className="text-xs text-muted-foreground">
                        {task.time}
                      </p>
                    )}
                    <button
                      type="button"
                      onClick={() => deleteTask.mutate(task.id)}
                      className="absolute top-0 right-0 opacity-0 group-hover:opacity-100 p-0.5 text-muted-foreground hover:text-destructive transition-all"
                      data-ocid={`planner.delete_button.${tidx + 1}`}
                    >
                      <Trash2 className="w-2.5 h-2.5" />
                    </button>
                  </motion.div>
                ))}
              <button
                type="button"
                onClick={() => openDialog(idx)}
                className="flex items-center justify-center w-full h-5 rounded border border-dashed border-border/50 hover:border-teal/40 text-muted-foreground hover:text-teal transition-colors"
                data-ocid={`planner.add_button.${idx + 1}`}
              >
                <Plus className="w-3 h-3" />
              </button>
            </div>
          </div>
        ))}
      </div>

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent
          className="bg-card border-border"
          data-ocid="planner.dialog"
        >
          <DialogHeader>
            <DialogTitle>Add task for {DAYS[selectedDay]}</DialogTitle>
          </DialogHeader>
          <div className="grid gap-3 py-2">
            <div className="grid gap-1">
              <Label>Task title</Label>
              <Input
                placeholder="Task name..."
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && handleAdd()}
                className="bg-muted/30 border-border"
                data-ocid="planner.input"
              />
            </div>
            <div className="grid gap-1">
              <Label>Time</Label>
              <Input
                type="time"
                value={time}
                onChange={(e) => setTime(e.target.value)}
                className="bg-muted/30 border-border"
                data-ocid="planner.time.input"
              />
            </div>
          </div>
          <DialogFooter>
            <Button
              variant="ghost"
              onClick={() => setDialogOpen(false)}
              data-ocid="planner.cancel_button"
            >
              Cancel
            </Button>
            <Button
              onClick={handleAdd}
              disabled={addTask.isPending}
              className="bg-teal text-primary-foreground hover:opacity-90"
              data-ocid="planner.submit_button"
            >
              Add Task
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
