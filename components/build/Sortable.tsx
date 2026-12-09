"use client";

import { useId, type ReactNode } from "react";
import { DndContext, KeyboardSensor, PointerSensor, closestCenter, useSensor, useSensors, type DragEndEvent } from "@dnd-kit/core";
import { SortableContext, arrayMove, sortableKeyboardCoordinates, useSortable, verticalListSortingStrategy } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { GripVertical } from "lucide-react";

/** Drag-and-drop reorder (mouse, touch and keyboard: Space to pick up, arrows to move, Space to drop). */
export function SortableList<T extends { id: string }>({ items, onReorder, render, label }: {
  items: T[];
  onReorder: (items: T[]) => void;
  render: (item: T, index: number, handle: ReactNode) => ReactNode;
  label: string;
}) {
  const dndId = useId();
  const sensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 4 } }), useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }));
  function onDragEnd(e: DragEndEvent) {
    if (!e.over || e.active.id === e.over.id) return;
    const from = items.findIndex((i) => i.id === e.active.id);
    const to = items.findIndex((i) => i.id === e.over!.id);
    onReorder(arrayMove(items, from, to));
  }
  return (
    <DndContext id={dndId} sensors={sensors} collisionDetection={closestCenter} onDragEnd={onDragEnd} accessibility={{ screenReaderInstructions: { draggable: `To reorder ${label}, press Space to pick up an item, use the arrow keys to move it, then press Space to drop it.` } }}>
      <SortableContext items={items.map((i) => i.id)} strategy={verticalListSortingStrategy}>
        {items.map((item, i) => <SortableItem key={item.id} id={item.id} label={label} index={i}>{(handle) => render(item, i, handle)}</SortableItem>)}
      </SortableContext>
    </DndContext>
  );
}

function SortableItem({ id, children, label, index }: { id: string; children: (handle: ReactNode) => ReactNode; label: string; index: number }) {
  const { attributes, listeners, setNodeRef, setActivatorNodeRef, transform, transition, isDragging } = useSortable({ id });
  const handle = (
    <button
      type="button"
      ref={setActivatorNodeRef}
      {...attributes}
      {...listeners}
      aria-label={`Drag to reorder ${label} item ${index + 1}`}
      className="flex h-9 w-7 shrink-0 cursor-grab touch-none items-center justify-center border-0 bg-transparent text-neutral-500 hover:text-navy"
    >
      <GripVertical size={18} aria-hidden="true" />
    </button>
  );
  return (
    <div ref={setNodeRef} style={{ transform: CSS.Transform.toString(transform), transition, zIndex: isDragging ? 10 : undefined, position: "relative" }} className={isDragging ? "opacity-90 shadow-lg" : undefined}>
      {children(handle)}
    </div>
  );
}
