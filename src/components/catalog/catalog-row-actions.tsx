"use client";

import { ArrowDown, ArrowUp, Pencil, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";

export type MoveDirection = "up" | "down";

interface CatalogMoveButtonsProps {
  name: string;
  disabled: boolean;
  isFirst: boolean;
  isLast: boolean;
  onMove: (direction: MoveDirection) => void;
}

export function CatalogMoveButtons({ name, disabled, isFirst, isLast, onMove }: CatalogMoveButtonsProps) {
  return (
    <>
      <Button
        variant="ghost"
        size="sm"
        onClick={() => onMove("up")}
        disabled={disabled || isFirst}
        aria-label={`Mover arriba ${name}`}
      >
        <ArrowUp className="h-3 w-3" />
      </Button>
      <Button
        variant="ghost"
        size="sm"
        onClick={() => onMove("down")}
        disabled={disabled || isLast}
        aria-label={`Mover abajo ${name}`}
      >
        <ArrowDown className="h-3 w-3" />
      </Button>
    </>
  );
}

interface CatalogEditButtonsProps {
  name: string;
  disabled: boolean;
  onEdit: () => void;
  onDelete: () => void;
}

export function CatalogEditButtons({ name, disabled, onEdit, onDelete }: CatalogEditButtonsProps) {
  return (
    <>
      <Button variant="ghost" size="sm" onClick={onEdit} disabled={disabled} aria-label={`Editar ${name}`}>
        <Pencil className="h-4 w-4" />
      </Button>
      <Button variant="ghost" size="sm" onClick={onDelete} disabled={disabled} aria-label={`Eliminar ${name}`}>
        <Trash2 className="h-4 w-4 text-destructive" />
      </Button>
    </>
  );
}
