import {
  useState,
  useRef,
  useCallback,
  useEffect,
  useReducer,
  createContext,
  useContext,
} from "react";

// ─── FONTS ───────────────────────────────────────────────────────────────────
const FontLoader = () => {
  useEffect(() => {
    const l = document.createElement("link");
    l.rel = "stylesheet";
    l.href =
      "https://fonts.googleapis.com/css2?family=Bricolage+Grotesque:wght@400;500;600;700;800&family=DM+Mono:wght@400;500&display=swap";
    document.head.appendChild(l);
  }, []);
  return null;
};

// ─── THEME ────────────────────────────────────────────────────────────────────
const COLORS = {
  bg: "#0e0e12",
  surface: "#16161c",
  card: "#1e1e28",
  border: "#2a2a38",
  accent: "#7c6af5",
  accentDim: "#7c6af522",
  text: "#e8e8f0",
  muted: "#6b6b88",
  dim: "#2e2e3e",
};

const PRIORITY = {
  low: { label: "Low", color: "#22c55e", bg: "#22c55e18" },
  medium: { label: "Medium", color: "#f59e0b", bg: "#f59e0b18" },
  high: { label: "High", color: "#ef4444", bg: "#ef444418" },
  urgent: { label: "Urgent", color: "#a855f7", bg: "#a855f718" },
};

const COLUMN_COLORS = [
  "#7c6af5",
  "#22c55e",
  "#f59e0b",
  "#ef4444",
  "#06b6d4",
  "#ec4899",
  "#f97316",
];

// ─── STATE (Zustand-pattern useReducer) ───────────────────────────────────────
function uid() {
  return Math.random().toString(36).slice(2, 9);
}

const defaultColumns = [
  { id: "col-1", title: "📋 Backlog", color: COLUMN_COLORS[0] },
  { id: "col-2", title: "🔄 In Progress", color: COLUMN_COLORS[1] },
  { id: "col-3", title: "✅ Done", color: COLUMN_COLORS[2] },
];

const defaultTasks = [
  {
    id: "t1",
    colId: "col-1",
    title: "Design system tokens",
    desc: "Set up CSS variables",
    priority: "high",
    tags: ["design"],
    createdAt: Date.now() - 5000,
  },
  {
    id: "t2",
    colId: "col-1",
    title: "API integration",
    desc: "Connect to REST endpoints",
    priority: "medium",
    tags: ["backend"],
    createdAt: Date.now() - 4000,
  },
  {
    id: "t3",
    colId: "col-2",
    title: "Drag & drop feature",
    desc: "Implement dnd-kit",
    priority: "urgent",
    tags: ["frontend"],
    createdAt: Date.now() - 3000,
  },
  {
    id: "t4",
    colId: "col-2",
    title: "Unit tests",
    desc: "Jest + Testing Library",
    priority: "low",
    tags: ["qa"],
    createdAt: Date.now() - 2000,
  },
  {
    id: "t5",
    colId: "col-3",
    title: "Project setup",
    desc: "Vite + React boilerplate",
    priority: "low",
    tags: ["devops"],
    createdAt: Date.now() - 1000,
  },
];

function reducer(state, action) {
  switch (action.type) {
    case "ADD_COLUMN": {
      const col = { id: uid(), title: action.title, color: action.color };
      return { ...state, columns: [...state.columns, col] };
    }
    case "DEL_COLUMN":
      return {
        ...state,
        columns: state.columns.filter((c) => c.id !== action.id),
        tasks: state.tasks.filter((t) => t.colId !== action.id),
      };
    case "EDIT_COLUMN":
      return {
        ...state,
        columns: state.columns.map((c) =>
          c.id === action.id ? { ...c, title: action.title } : c,
        ),
      };
    case "ADD_TASK": {
      const task = {
        id: uid(),
        colId: action.colId,
        title: action.title,
        desc: action.desc || "",
        priority: action.priority || "medium",
        tags: action.tags || [],
        createdAt: Date.now(),
      };
      return { ...state, tasks: [...state.tasks, task] };
    }
    case "DEL_TASK":
      return { ...state, tasks: state.tasks.filter((t) => t.id !== action.id) };
    case "EDIT_TASK":
      return {
        ...state,
        tasks: state.tasks.map((t) =>
          t.id === action.id ? { ...t, ...action.patch } : t,
        ),
      };
    case "MOVE_TASK": {
      // Move task to new column, insert at index
      const { taskId, toColId, toIndex } = action;
      const task = state.tasks.find((t) => t.id === taskId);
      if (!task) return state;
      const others = state.tasks.filter((t) => t.id !== taskId);
      const colTasks = others.filter((t) => t.colId === toColId);
      const restTasks = others.filter((t) => t.colId !== toColId);
      colTasks.splice(toIndex, 0, { ...task, colId: toColId });
      return { ...state, tasks: [...restTasks, ...colTasks] };
    }
    case "REORDER_COLUMNS": {
      return { ...state, columns: action.columns };
    }
    default:
      return state;
  }
}

const StoreCtx = createContext(null);
function useStore() {
  return useContext(StoreCtx);
}

// ─── DND ENGINE (custom, no external lib needed) ──────────────────────────────
// We implement our own lightweight DND to avoid CDN issues

function useDrag({ id, type, data }) {
  const ref = useRef(null);

  const onMouseDown = useCallback(
    (e) => {
      if (e.button !== 0) return;
      window.__dndStart?.({
        id,
        type,
        data,
        originEl: ref.current,
        startX: e.clientX,
        startY: e.clientY,
      });
    },
    [id, type, data],
  );

  return { ref, onMouseDown };
}

// ─── MODAL ────────────────────────────────────────────────────────────────────
function Modal({ open, onClose, children }) {
  useEffect(() => {
    if (!open) return;
    const esc = (e) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", esc);
    return () => window.removeEventListener("keydown", esc);
  }, [open, onClose]);

  if (!open) return null;
  return (
    <div
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      style={{
        position: "fixed",
        inset: 0,
        background: "rgba(0,0,0,0.7)",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        zIndex: 1000,
        padding: 16,
      }}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        style={{
          background: COLORS.card,
          border: `1px solid ${COLORS.border}`,
          borderRadius: 16,
          padding: 24,
          width: "100%",
          maxWidth: 440,
          boxShadow: "0 24px 80px rgba(0,0,0,0.6)",
        }}
      >
        {children}
      </div>
    </div>
  );
}

// ─── TAG PILL ─────────────────────────────────────────────────────────────────
function TagPill({ tag, onRemove }) {
  return (
    <span
      style={{
        display: "inline-flex",
        alignItems: "center",
        gap: 4,
        background: "#7c6af518",
        border: "1px solid #7c6af544",
        color: "#a89ef8",
        borderRadius: 20,
        padding: "2px 10px",
        fontSize: 11,
        fontFamily: "'DM Mono', monospace",
      }}
    >
      {tag}
      {onRemove && (
        <span
          onClick={onRemove}
          style={{ cursor: "pointer", opacity: 0.6, lineHeight: 1 }}
        >
          ×
        </span>
      )}
    </span>
  );
}

// ─── PRIORITY BADGE ───────────────────────────────────────────────────────────
function PriorityBadge({ priority }) {
  const p = PRIORITY[priority] || PRIORITY.medium;
  return (
    <span
      style={{
        display: "inline-flex",
        alignItems: "center",
        gap: 4,
        background: p.bg,
        color: p.color,
        border: `1px solid ${p.color}44`,
        borderRadius: 6,
        padding: "2px 8px",
        fontSize: 10,
        fontFamily: "'DM Mono', monospace",
        fontWeight: 500,
        letterSpacing: "0.04em",
      }}
    >
      <span
        style={{
          width: 5,
          height: 5,
          borderRadius: "50%",
          background: p.color,
          display: "inline-block",
        }}
      />
      {p.label}
    </span>
  );
}

// ─── TASK FORM ────────────────────────────────────────────────────────────────
function TaskForm({ colId, onClose, editTask }) {
  const { dispatch } = useStore();
  const [title, setTitle] = useState(editTask?.title || "");
  const [desc, setDesc] = useState(editTask?.desc || "");
  const [priority, setPriority] = useState(editTask?.priority || "medium");
  const [tags, setTags] = useState(editTask?.tags || []);
  const [tagInput, setTagInput] = useState("");

  const addTag = () => {
    const t = tagInput.trim().toLowerCase();
    if (t && !tags.includes(t)) setTags((p) => [...p, t]);
    setTagInput("");
  };

  const submit = () => {
    if (!title.trim()) return;
    if (editTask) {
      dispatch({
        type: "EDIT_TASK",
        id: editTask.id,
        patch: { title, desc, priority, tags },
      });
    } else {
      dispatch({ type: "ADD_TASK", colId, title, desc, priority, tags });
    }
    onClose();
  };

  const inp = (extra = {}) => ({
    style: {
      width: "100%",
      boxSizing: "border-box",
      background: COLORS.surface,
      border: `1px solid ${COLORS.border}`,
      borderRadius: 8,
      padding: "9px 12px",
      color: COLORS.text,
      fontSize: 13,
      fontFamily: "'Bricolage Grotesque', sans-serif",
      outline: "none",
      ...extra,
    },
  });

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
      <h3
        style={{ margin: 0, fontSize: 17, fontWeight: 700, color: COLORS.text }}
      >
        {editTask ? "Edit Task" : "New Task"}
      </h3>

      <div>
        <label style={lbl}>Title</label>
        <input
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="What needs to be done?"
          autoFocus
          onKeyDown={(e) => e.key === "Enter" && submit()}
          {...inp()}
        />
      </div>

      <div>
        <label style={lbl}>Description</label>
        <textarea
          value={desc}
          onChange={(e) => setDesc(e.target.value)}
          placeholder="Add details…"
          rows={3}
          {...inp({ resize: "vertical" })}
        />
      </div>

      <div>
        <label style={lbl}>Priority</label>
        <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
          {Object.entries(PRIORITY).map(([key, p]) => (
            <button
              key={key}
              onClick={() => setPriority(key)}
              style={{
                padding: "5px 12px",
                borderRadius: 8,
                fontSize: 12,
                cursor: "pointer",
                border: `1.5px solid ${priority === key ? p.color : COLORS.border}`,
                background: priority === key ? p.bg : "transparent",
                color: priority === key ? p.color : COLORS.muted,
                fontFamily: "'DM Mono', monospace",
                fontWeight: 500,
                transition: "all 0.15s",
              }}
            >
              {p.label}
            </button>
          ))}
        </div>
      </div>

      <div>
        <label style={lbl}>Tags</label>
        <div
          style={{ display: "flex", flexWrap: "wrap", gap: 6, marginBottom: 8 }}
        >
          {tags.map((t) => (
            <TagPill
              key={t}
              tag={t}
              onRemove={() => setTags((p) => p.filter((x) => x !== t))}
            />
          ))}
        </div>
        <div style={{ display: "flex", gap: 8 }}>
          <input
            value={tagInput}
            onChange={(e) => setTagInput(e.target.value)}
            placeholder="Add tag…"
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                e.preventDefault();
                addTag();
              }
            }}
            {...inp({ flex: 1 })}
          />
          <button onClick={addTag} style={outlineBtn}>
            Add
          </button>
        </div>
      </div>

      <div
        style={{
          display: "flex",
          gap: 10,
          justifyContent: "flex-end",
          marginTop: 4,
        }}
      >
        <button onClick={onClose} style={outlineBtn}>
          Cancel
        </button>
        <button
          onClick={submit}
          disabled={!title.trim()}
          style={{
            padding: "9px 20px",
            borderRadius: 8,
            border: "none",
            background: title.trim() ? COLORS.accent : COLORS.dim,
            color: title.trim() ? "#fff" : COLORS.muted,
            fontFamily: "'Bricolage Grotesque', sans-serif",
            fontSize: 13,
            fontWeight: 600,
            cursor: title.trim() ? "pointer" : "not-allowed",
            transition: "all 0.15s",
          }}
        >
          {editTask ? "Save Changes" : "Add Task"}
        </button>
      </div>
    </div>
  );
}
const lbl = {
  display: "block",
  fontSize: 11,
  color: COLORS.muted,
  marginBottom: 6,
  fontFamily: "'DM Mono', monospace",
  letterSpacing: "0.06em",
  textTransform: "uppercase",
};
const outlineBtn = {
  padding: "8px 16px",
  borderRadius: 8,
  border: `1px solid ${COLORS.border}`,
  background: "transparent",
  color: COLORS.muted,
  fontFamily: "'Bricolage Grotesque', sans-serif",
  fontSize: 13,
  cursor: "pointer",
};

// ─── TASK CARD ────────────────────────────────────────────────────────────────
function TaskCard({ task, colColor, isDragging, dragHandleProps }) {
  const { dispatch } = useStore();
  const [editOpen, setEditOpen] = useState(false);
  const [hover, setHover] = useState(false);

  return (
    <>
      <div
        {...dragHandleProps}
        onMouseEnter={() => setHover(true)}
        onMouseLeave={() => setHover(false)}
        style={{
          background: hover ? "#22223088" : COLORS.card,
          border: `1px solid ${hover ? colColor + "55" : COLORS.border}`,
          borderLeft: `3px solid ${colColor}`,
          borderRadius: 10,
          padding: "12px 14px",
          cursor: "grab",
          transition: "all 0.15s",
          opacity: isDragging ? 0.35 : 1,
          userSelect: "none",
          position: "relative",
          transform: hover && !isDragging ? "translateY(-1px)" : "none",
          boxShadow: hover ? `0 4px 20px rgba(0,0,0,0.4)` : "none",
        }}
      >
        {/* Top row */}
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "flex-start",
            gap: 8,
          }}
        >
          <span
            style={{
              fontSize: 13,
              fontWeight: 600,
              color: COLORS.text,
              lineHeight: 1.4,
              flex: 1,
            }}
          >
            {task.title}
          </span>
          <div
            style={{
              display: "flex",
              gap: 4,
              opacity: hover ? 1 : 0,
              transition: "opacity 0.15s",
              flexShrink: 0,
            }}
          >
            <span
              onClick={(e) => {
                e.stopPropagation();
                setEditOpen(true);
              }}
              style={iconBtn}
              title="Edit"
            >
              ✏️
            </span>
            <span
              onClick={(e) => {
                e.stopPropagation();
                dispatch({ type: "DEL_TASK", id: task.id });
              }}
              style={iconBtn}
              title="Delete"
            >
              🗑
            </span>
          </div>
        </div>

        {/* Desc */}
        {task.desc && (
          <p
            style={{
              margin: "6px 0 0",
              fontSize: 11,
              color: COLORS.muted,
              lineHeight: 1.5,
            }}
          >
            {task.desc}
          </p>
        )}

        {/* Footer */}
        <div
          style={{
            display: "flex",
            flexWrap: "wrap",
            gap: 6,
            marginTop: 10,
            alignItems: "center",
          }}
        >
          <PriorityBadge priority={task.priority} />
          {task.tags?.map((t) => (
            <TagPill key={t} tag={t} />
          ))}
        </div>
      </div>

      <Modal open={editOpen} onClose={() => setEditOpen(false)}>
        <TaskForm
          editTask={task}
          colId={task.colId}
          onClose={() => setEditOpen(false)}
        />
      </Modal>
    </>
  );
}
const iconBtn = {
  fontSize: 12,
  cursor: "pointer",
  padding: "2px 4px",
  borderRadius: 4,
  lineHeight: 1,
};

// ─── ADD COLUMN FORM ──────────────────────────────────────────────────────────
function AddColumnForm({ onClose }) {
  const { dispatch } = useStore();
  const [title, setTitle] = useState("");
  const [colorIdx, setColorIdx] = useState(0);

  const submit = () => {
    if (!title.trim()) return;
    dispatch({ type: "ADD_COLUMN", title, color: COLUMN_COLORS[colorIdx] });
    onClose();
  };

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
      <h3
        style={{ margin: 0, fontSize: 17, fontWeight: 700, color: COLORS.text }}
      >
        New Column
      </h3>
      <div>
        <label style={lbl}>Column name</label>
        <input
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="e.g. In Review"
          autoFocus
          onKeyDown={(e) => e.key === "Enter" && submit()}
          style={{
            width: "100%",
            boxSizing: "border-box",
            background: COLORS.surface,
            border: `1px solid ${COLORS.border}`,
            borderRadius: 8,
            padding: "9px 12px",
            color: COLORS.text,
            fontSize: 13,
            outline: "none",
            fontFamily: "'Bricolage Grotesque', sans-serif",
          }}
        />
      </div>
      <div>
        <label style={lbl}>Color</label>
        <div style={{ display: "flex", gap: 8 }}>
          {COLUMN_COLORS.map((c, i) => (
            <div
              key={c}
              onClick={() => setColorIdx(i)}
              style={{
                width: 24,
                height: 24,
                borderRadius: "50%",
                background: c,
                cursor: "pointer",
                border:
                  colorIdx === i
                    ? `3px solid ${COLORS.text}`
                    : `2px solid transparent`,
                boxSizing: "border-box",
                transition: "border 0.1s",
              }}
            />
          ))}
        </div>
      </div>
      <div style={{ display: "flex", gap: 10, justifyContent: "flex-end" }}>
        <button onClick={onClose} style={outlineBtn}>
          Cancel
        </button>
        <button
          onClick={submit}
          disabled={!title.trim()}
          style={{
            padding: "9px 20px",
            borderRadius: 8,
            border: "none",
            background: title.trim() ? COLUMN_COLORS[colorIdx] : COLORS.dim,
            color: "#fff",
            fontSize: 13,
            fontWeight: 600,
            cursor: title.trim() ? "pointer" : "not-allowed",
            fontFamily: "'Bricolage Grotesque', sans-serif",
          }}
        >
          Create Column
        </button>
      </div>
    </div>
  );
}

// ─── COLUMN ───────────────────────────────────────────────────────────────────
function Column({
  col,
  tasks,
  dndState,
  onDragStart,
  onTaskDragOver,
  onColDragOver,
  onDrop,
}) {
  const { dispatch } = useStore();
  const [addOpen, setAddOpen] = useState(false);
  const [editing, setEditing] = useState(false);
  const [editVal, setEditVal] = useState(col.title);
  const [collapsed, setCollapsed] = useState(false);

  const isDraggingOver = dndState?.overColId === col.id;
  const isColDragging = dndState?.type === "col" && dndState?.id === col.id;

  const saveTitle = () => {
    if (editVal.trim())
      dispatch({ type: "EDIT_COLUMN", id: col.id, title: editVal.trim() });
    setEditing(false);
  };

  return (
    <div
      onDragOver={(e) => {
        e.preventDefault();
        onColDragOver(col.id);
      }}
      onDrop={(e) => {
        e.preventDefault();
        onDrop(col.id, tasks.length);
      }}
      style={{
        width: 280,
        flexShrink: 0,
        background: COLORS.surface,
        border: `1px solid ${isDraggingOver && dndState?.type === "task" ? col.color : COLORS.border}`,
        borderRadius: 14,
        display: "flex",
        flexDirection: "column",
        maxHeight: "calc(100vh - 160px)",
        opacity: isColDragging ? 0.5 : 1,
        transition: "border-color 0.2s, opacity 0.2s",
        boxShadow:
          isDraggingOver && dndState?.type === "task"
            ? `0 0 0 2px ${col.color}44`
            : "none",
      }}
      draggable
      onDragStart={() => onDragStart("col", col.id)}
    >
      {/* Column Header */}
      <div
        style={{
          padding: "14px 14px 10px",
          borderBottom: `1px solid ${COLORS.border}`,
          background: `linear-gradient(135deg, ${col.color}18 0%, transparent 100%)`,
          borderRadius: "13px 13px 0 0",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
          <div
            style={{
              width: 8,
              height: 8,
              borderRadius: "50%",
              background: col.color,
              flexShrink: 0,
            }}
          />

          {editing ? (
            <input
              value={editVal}
              autoFocus
              onChange={(e) => setEditVal(e.target.value)}
              onBlur={saveTitle}
              onKeyDown={(e) => {
                if (e.key === "Enter") saveTitle();
                if (e.key === "Escape") setEditing(false);
              }}
              style={{
                flex: 1,
                background: "transparent",
                border: "none",
                borderBottom: `1px solid ${col.color}`,
                color: COLORS.text,
                fontFamily: "'Bricolage Grotesque', sans-serif",
                fontSize: 13,
                fontWeight: 700,
                outline: "none",
                padding: "1px 0",
              }}
            />
          ) : (
            <span
              onDoubleClick={() => {
                setEditing(true);
                setEditVal(col.title);
              }}
              style={{
                flex: 1,
                fontSize: 13,
                fontWeight: 700,
                color: COLORS.text,
                cursor: "default",
              }}
              title="Double-click to rename"
            >
              {col.title}
            </span>
          )}

          <span
            style={{
              background: COLORS.dim,
              color: COLORS.muted,
              borderRadius: 6,
              padding: "1px 7px",
              fontSize: 11,
              fontFamily: "'DM Mono',monospace",
            }}
          >
            {tasks.length}
          </span>

          <span
            onClick={() => setCollapsed((c) => !c)}
            style={{
              ...iconBtn,
              cursor: "pointer",
              color: COLORS.muted,
              fontSize: 14,
            }}
            title={collapsed ? "Expand" : "Collapse"}
          >
            {collapsed ? "▸" : "▾"}
          </span>
          <span
            onClick={() => dispatch({ type: "DEL_COLUMN", id: col.id })}
            style={{ ...iconBtn, color: COLORS.muted }}
            title="Delete column"
          >
            ✕
          </span>
        </div>
      </div>

      {/* Tasks */}
      {!collapsed && (
        <div
          style={{
            flex: 1,
            overflowY: "auto",
            padding: "10px 10px 6px",
            display: "flex",
            flexDirection: "column",
            gap: 8,
          }}
        >
          {tasks.map((task, idx) => (
            <div
              key={task.id}
              draggable
              onDragStart={(e) => {
                e.stopPropagation();
                onDragStart("task", task.id);
              }}
              onDragOver={(e) => {
                e.preventDefault();
                e.stopPropagation();
                onTaskDragOver(col.id, idx);
              }}
              onDrop={(e) => {
                e.preventDefault();
                e.stopPropagation();
                onDrop(col.id, idx);
              }}
            >
              {/* Drop indicator */}
              {dndState?.type === "task" &&
                dndState?.overColId === col.id &&
                dndState?.overIndex === idx && (
                  <div
                    style={{
                      height: 3,
                      background: col.color,
                      borderRadius: 2,
                      marginBottom: 6,
                      opacity: 0.7,
                    }}
                  />
                )}
              <TaskCard
                task={task}
                colColor={col.color}
                isDragging={
                  dndState?.type === "task" && dndState?.id === task.id
                }
                dragHandleProps={{}}
              />
            </div>
          ))}

          {/* Drop zone at end */}
          {dndState?.type === "task" &&
            dndState?.overColId === col.id &&
            dndState?.overIndex === tasks.length && (
              <div
                style={{
                  height: 3,
                  background: col.color,
                  borderRadius: 2,
                  opacity: 0.7,
                }}
              />
            )}

          {tasks.length === 0 && !dndState && (
            <div
              style={{
                textAlign: "center",
                padding: "24px 0",
                fontSize: 12,
                color: COLORS.muted,
                fontFamily: "'DM Mono', monospace",
                border: `1.5px dashed ${COLORS.dim}`,
                borderRadius: 8,
              }}
            >
              Drop tasks here
            </div>
          )}
        </div>
      )}

      {/* Add task */}
      {!collapsed && (
        <div style={{ padding: "6px 10px 10px" }}>
          <button
            onClick={() => setAddOpen(true)}
            style={{
              width: "100%",
              padding: "8px",
              borderRadius: 8,
              border: `1px dashed ${COLORS.border}`,
              background: "transparent",
              color: COLORS.muted,
              fontSize: 12,
              cursor: "pointer",
              fontFamily: "'Bricolage Grotesque', sans-serif",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              gap: 6,
              transition: "all 0.15s",
            }}
            onMouseEnter={(e) => {
              e.target.style.borderColor = col.color;
              e.target.style.color = col.color;
            }}
            onMouseLeave={(e) => {
              e.target.style.borderColor = COLORS.border;
              e.target.style.color = COLORS.muted;
            }}
          >
            <span style={{ fontSize: 16, lineHeight: 1 }}>+</span> Add task
          </button>
        </div>
      )}

      <Modal open={addOpen} onClose={() => setAddOpen(false)}>
        <TaskForm colId={col.id} onClose={() => setAddOpen(false)} />
      </Modal>
    </div>
  );
}

// ─── SEARCH BAR ───────────────────────────────────────────────────────────────
function SearchBar({ value, onChange }) {
  return (
    <div style={{ position: "relative", width: 260 }}>
      <span
        style={{
          position: "absolute",
          left: 12,
          top: "50%",
          transform: "translateY(-50%)",
          fontSize: 14,
          pointerEvents: "none",
        }}
      >
        🔍
      </span>
      <input
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder="Search tasks…"
        style={{
          width: "100%",
          boxSizing: "border-box",
          background: COLORS.surface,
          border: `1px solid ${COLORS.border}`,
          borderRadius: 10,
          padding: "8px 12px 8px 36px",
          color: COLORS.text,
          fontSize: 13,
          outline: "none",
          fontFamily: "'Bricolage Grotesque', sans-serif",
          transition: "border-color 0.2s",
        }}
        onFocus={(e) => (e.target.style.borderColor = COLORS.accent)}
        onBlur={(e) => (e.target.style.borderColor = COLORS.border)}
      />
      {value && (
        <span
          onClick={() => onChange("")}
          style={{
            position: "absolute",
            right: 10,
            top: "50%",
            transform: "translateY(-50%)",
            cursor: "pointer",
            color: COLORS.muted,
            fontSize: 14,
          }}
        >
          ×
        </span>
      )}
    </div>
  );
}

// ─── STATS BAR ────────────────────────────────────────────────────────────────
function StatsBar({ tasks }) {
  const stats = Object.keys(PRIORITY).map((p) => ({
    ...PRIORITY[p],
    key: p,
    count: tasks.filter((t) => t.priority === p).length,
  }));
  return (
    <div style={{ display: "flex", gap: 10, alignItems: "center" }}>
      {stats.map(
        (s) =>
          s.count > 0 && (
            <span
              key={s.key}
              style={{
                display: "flex",
                alignItems: "center",
                gap: 5,
                fontSize: 11,
                color: s.color,
                fontFamily: "'DM Mono', monospace",
              }}
            >
              <span
                style={{
                  width: 6,
                  height: 6,
                  borderRadius: "50%",
                  background: s.color,
                }}
              />
              {s.count} {s.label}
            </span>
          ),
      )}
      <span
        style={{
          fontSize: 11,
          color: COLORS.muted,
          fontFamily: "'DM Mono', monospace",
        }}
      >
        · {tasks.length} total
      </span>
    </div>
  );
}

// ─── FILTER BAR ───────────────────────────────────────────────────────────────
function FilterBar({ selected, onChange }) {
  return (
    <div style={{ display: "flex", gap: 6 }}>
      <button
        onClick={() => onChange("")}
        style={{
          ...filterBtnBase,
          borderColor: !selected ? COLORS.accent : COLORS.border,
          color: !selected ? COLORS.accent : COLORS.muted,
          background: !selected ? COLORS.accentDim : "transparent",
        }}
      >
        All
      </button>
      {Object.entries(PRIORITY).map(([k, p]) => (
        <button
          key={k}
          onClick={() => onChange(selected === k ? "" : k)}
          style={{
            ...filterBtnBase,
            borderColor: selected === k ? p.color : COLORS.border,
            color: selected === k ? p.color : COLORS.muted,
            background: selected === k ? p.bg : "transparent",
          }}
        >
          {p.label}
        </button>
      ))}
    </div>
  );
}
const filterBtnBase = {
  padding: "5px 12px",
  borderRadius: 8,
  border: "1px solid",
  fontSize: 11,
  cursor: "pointer",
  fontFamily: "'DM Mono', monospace",
  fontWeight: 500,
  transition: "all 0.15s",
};

// ─── MAIN APP ─────────────────────────────────────────────────────────────────
export default function Trello() {
  const [state, dispatch] = useReducer(reducer, {
    columns: defaultColumns,
    tasks: defaultTasks,
  });
  const [search, setSearch] = useState("");
  const [priority, setPriority] = useState("");
  const [addColOpen, setAddColOpen] = useState(false);
  const [dndState, setDndState] = useState(null); // { type, id, overColId, overIndex }

  // ── DND handlers ──
  const onDragStart = useCallback((type, id) => {
    setDndState({ type, id, overColId: null, overIndex: null });
  }, []);

  const onTaskDragOver = useCallback((colId, index) => {
    setDndState((s) => (s ? { ...s, overColId: colId, overIndex: index } : s));
  }, []);

  const onColDragOver = useCallback((colId) => {
    setDndState((s) => (s ? { ...s, overColId: colId } : s));
  }, []);

  const onDrop = useCallback(
    (toColId, toIndex) => {
      if (!dndState) return;
      if (dndState.type === "task") {
        dispatch({ type: "MOVE_TASK", taskId: dndState.id, toColId, toIndex });
      } else if (dndState.type === "col") {
        // Reorder columns
        const cols = [...state.columns];
        const fromIdx = cols.findIndex((c) => c.id === dndState.id);
        const toIdx = cols.findIndex((c) => c.id === toColId);
        if (fromIdx !== -1 && toIdx !== -1 && fromIdx !== toIdx) {
          const [moved] = cols.splice(fromIdx, 1);
          cols.splice(toIdx, 0, moved);
          dispatch({ type: "REORDER_COLUMNS", columns: cols });
        }
      }
      setDndState(null);
    },
    [dndState, state.columns],
  );

  const onDragEnd = useCallback(() => setDndState(null), []);

  useEffect(() => {
    window.addEventListener("dragend", onDragEnd);
    return () => window.removeEventListener("dragend", onDragEnd);
  }, [onDragEnd]);

  // ── Filtering ──
  const filtered = state.tasks.filter((t) => {
    const q = search.toLowerCase();
    const matchSearch =
      !q ||
      t.title.toLowerCase().includes(q) ||
      t.desc?.toLowerCase().includes(q) ||
      t.tags?.some((tag) => tag.includes(q));
    const matchPriority = !priority || t.priority === priority;
    return matchSearch && matchPriority;
  });

  const tasksForCol = (colId) => filtered.filter((t) => t.colId === colId);

  return (
    <StoreCtx.Provider value={{ state, dispatch }}>
      <FontLoader />
      <div
        style={{
          minHeight: "100vh",
          background: COLORS.bg,
          color: COLORS.text,
          fontFamily: "'Bricolage Grotesque', sans-serif",
        }}
      >
        {/* ── Topbar ── */}
        <div
          style={{
            position: "sticky",
            top: 0,
            zIndex: 100,
            background: `${COLORS.bg}ee`,
            backdropFilter: "blur(12px)",
            borderBottom: `1px solid ${COLORS.border}`,
            padding: "12px 24px",
            display: "flex",
            alignItems: "center",
            flexWrap: "wrap",
            gap: 12,
          }}
        >
          {/* Logo */}
          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: 10,
              marginRight: 8,
            }}
          >
            <div
              style={{
                width: 32,
                height: 32,
                borderRadius: 8,
                background: `linear-gradient(135deg, ${COLORS.accent}, #c084fc)`,
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                fontSize: 16,
                fontWeight: 800,
              }}
            >
              K
            </div>
            <span
              style={{
                fontWeight: 800,
                fontSize: 17,
                letterSpacing: "-0.03em",
              }}
            >
              Kanba<span style={{ color: COLORS.accent }}>.</span>
            </span>
          </div>

          <SearchBar value={search} onChange={setSearch} />
          <FilterBar selected={priority} onChange={setPriority} />

          <div
            style={{
              marginLeft: "auto",
              display: "flex",
              alignItems: "center",
              gap: 10,
            }}
          >
            <StatsBar tasks={state.tasks} />
            <button
              onClick={() => setAddColOpen(true)}
              style={{
                padding: "8px 16px",
                borderRadius: 10,
                border: `1px solid ${COLORS.accent}`,
                background: COLORS.accentDim,
                color: COLORS.accent,
                fontSize: 13,
                fontWeight: 600,
                cursor: "pointer",
                fontFamily: "'Bricolage Grotesque', sans-serif",
                display: "flex",
                alignItems: "center",
                gap: 6,
                transition: "all 0.15s",
              }}
              onMouseEnter={(e) =>
                (e.currentTarget.style.background = `${COLORS.accent}33`)
              }
              onMouseLeave={(e) =>
                (e.currentTarget.style.background = COLORS.accentDim)
              }
            >
              <span style={{ fontSize: 17, lineHeight: 1 }}>+</span> Add Column
            </button>
          </div>
        </div>

        {/* ── Board ── */}
        <div
          style={{
            display: "flex",
            gap: 16,
            padding: "20px 24px 40px",
            overflowX: "auto",
            alignItems: "flex-start",
            minHeight: "calc(100vh - 70px)",
          }}
        >
          {state.columns.map((col) => (
            <Column
              key={col.id}
              col={col}
              tasks={tasksForCol(col.id)}
              dndState={dndState}
              onDragStart={onDragStart}
              onTaskDragOver={onTaskDragOver}
              onColDragOver={onColDragOver}
              onDrop={onDrop}
            />
          ))}

          {/* Empty add column hint */}
          {state.columns.length === 0 && (
            <div
              style={{
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                width: "100%",
                padding: "80px 0",
                color: COLORS.muted,
                fontSize: 14,
                flexDirection: "column",
                gap: 12,
              }}
            >
              <span style={{ fontSize: 48 }}>🗂</span>
              <span>Create your first column to get started</span>
            </div>
          )}

          {/* Ghost column hint while dragging col */}
          <button
            onClick={() => setAddColOpen(true)}
            style={{
              width: 280,
              flexShrink: 0,
              height: 120,
              borderRadius: 14,
              border: `2px dashed ${COLORS.border}`,
              background: "transparent",
              color: COLORS.muted,
              fontSize: 13,
              cursor: "pointer",
              fontFamily: "'Bricolage Grotesque', sans-serif",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              gap: 8,
              transition: "all 0.2s",
              alignSelf: "flex-start",
            }}
            onMouseEnter={(e) => {
              e.currentTarget.style.borderColor = COLORS.accent;
              e.currentTarget.style.color = COLORS.accent;
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.borderColor = COLORS.border;
              e.currentTarget.style.color = COLORS.muted;
            }}
          >
            <span style={{ fontSize: 20 }}>+</span> New Column
          </button>
        </div>
      </div>

      <Modal open={addColOpen} onClose={() => setAddColOpen(false)}>
        <AddColumnForm onClose={() => setAddColOpen(false)} />
      </Modal>

      <style>{`
        * { box-sizing: border-box; }
        ::-webkit-scrollbar { width: 5px; height: 5px; }
        ::-webkit-scrollbar-track { background: transparent; }
        ::-webkit-scrollbar-thumb { background: ${COLORS.border}; border-radius: 3px; }
        ::-webkit-scrollbar-thumb:hover { background: ${COLORS.muted}; }
        input::placeholder, textarea::placeholder { color: ${COLORS.muted}; opacity: 0.7; }
        textarea { resize: vertical; }
      `}</style>
    </StoreCtx.Provider>
  );
}
