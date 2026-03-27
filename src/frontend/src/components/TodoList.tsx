import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Plus, Trash2 } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { useState } from "react";
import { Variant_low_high_medium } from "../backend.d";
import {
  useCreateTodo,
  useDeleteTodo,
  useTodos,
  useToggleTodo,
} from "../hooks/useQueries";

type FilterType = "all" | "active" | "done";

const priorityConfig = {
  [Variant_low_high_medium.high]: {
    label: "High",
    className: "bg-priority-high/20 text-priority-high border-priority-high/40",
  },
  [Variant_low_high_medium.medium]: {
    label: "Med",
    className:
      "bg-priority-medium/20 text-priority-medium border-priority-medium/40",
  },
  [Variant_low_high_medium.low]: {
    label: "Low",
    className: "bg-priority-low/20 text-priority-low border-priority-low/40",
  },
};

export function TodoList() {
  const { data: todos = [], isLoading } = useTodos();
  const createTodo = useCreateTodo();
  const toggleTodo = useToggleTodo();
  const deleteTodo = useDeleteTodo();

  const [newTitle, setNewTitle] = useState("");
  const [priority, setPriority] = useState<Variant_low_high_medium>(
    Variant_low_high_medium.medium,
  );
  const [filter, setFilter] = useState<FilterType>("all");

  const filteredTodos = todos.filter((t) => {
    if (filter === "active") return !t.isCompleted;
    if (filter === "done") return t.isCompleted;
    return true;
  });

  const handleAdd = () => {
    if (!newTitle.trim()) return;
    createTodo.mutate(
      { title: newTitle.trim(), priority },
      {
        onSuccess: () => setNewTitle(""),
      },
    );
  };

  return (
    <div className="flex flex-col gap-3">
      <div className="flex gap-2">
        <Input
          placeholder="Add a task..."
          value={newTitle}
          onChange={(e) => setNewTitle(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && handleAdd()}
          className="flex-1 h-8 text-sm bg-muted/30 border-border"
          data-ocid="todo.input"
        />
        <Select
          value={priority}
          onValueChange={(v) => setPriority(v as Variant_low_high_medium)}
        >
          <SelectTrigger
            className="w-20 h-8 text-xs bg-muted/30 border-border"
            data-ocid="todo.select"
          >
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value={Variant_low_high_medium.high}>High</SelectItem>
            <SelectItem value={Variant_low_high_medium.medium}>Med</SelectItem>
            <SelectItem value={Variant_low_high_medium.low}>Low</SelectItem>
          </SelectContent>
        </Select>
        <Button
          size="sm"
          onClick={handleAdd}
          disabled={createTodo.isPending}
          className="bg-teal text-primary-foreground hover:opacity-90 h-8 px-2"
          data-ocid="todo.add_button"
        >
          <Plus className="w-4 h-4" />
        </Button>
      </div>

      <Tabs value={filter} onValueChange={(v) => setFilter(v as FilterType)}>
        <TabsList className="h-7 bg-muted/40">
          <TabsTrigger
            value="all"
            className="text-xs h-6"
            data-ocid="todo.filter.tab"
          >
            All
          </TabsTrigger>
          <TabsTrigger
            value="active"
            className="text-xs h-6"
            data-ocid="todo.filter.tab"
          >
            Active
          </TabsTrigger>
          <TabsTrigger
            value="done"
            className="text-xs h-6"
            data-ocid="todo.filter.tab"
          >
            Done
          </TabsTrigger>
        </TabsList>
      </Tabs>

      {isLoading && (
        <div
          className="text-muted-foreground text-sm"
          data-ocid="todo.loading_state"
        >
          Loading...
        </div>
      )}

      <div className="flex flex-col gap-1.5 max-h-56 overflow-y-auto">
        <AnimatePresence>
          {filteredTodos.length === 0 && !isLoading && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="text-muted-foreground text-sm py-3 text-center"
              data-ocid="todo.empty_state"
            >
              No tasks here!
            </motion.div>
          )}

          {filteredTodos.map((todo, idx) => (
            <motion.div
              key={todo.id.toString()}
              initial={{ opacity: 0, x: -8 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: 8 }}
              transition={{ delay: idx * 0.04 }}
              className="flex items-center gap-2.5 p-2 rounded-md hover:bg-muted/30 group"
              data-ocid={`todo.item.${idx + 1}`}
            >
              <Checkbox
                checked={todo.isCompleted}
                onCheckedChange={() => toggleTodo.mutate(todo.id)}
                className="border-border data-[state=checked]:bg-teal data-[state=checked]:border-teal"
                data-ocid={`todo.checkbox.${idx + 1}`}
              />
              <span
                className={`flex-1 text-sm ${
                  todo.isCompleted
                    ? "line-through text-muted-foreground"
                    : "text-foreground"
                }`}
              >
                {todo.title}
              </span>
              <Badge
                variant="outline"
                className={`text-xs px-1.5 py-0 h-4 ${priorityConfig[todo.priority]?.className}`}
              >
                {priorityConfig[todo.priority]?.label}
              </Badge>
              <button
                type="button"
                onClick={() => deleteTodo.mutate(todo.id)}
                className="opacity-0 group-hover:opacity-100 text-muted-foreground hover:text-destructive transition-all"
                data-ocid={`todo.delete_button.${idx + 1}`}
              >
                <Trash2 className="w-3 h-3" />
              </button>
            </motion.div>
          ))}
        </AnimatePresence>
      </div>
    </div>
  );
}
