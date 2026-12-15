import type { ComponentProps, ComponentType, ElementType, ReactNode } from "react";
import type { SerializableProps } from "@takazudo/zudo-sg/preview/external-runtime";
import type { PreviewTheme } from "@takazudo/zudo-sg/preview/messages";

export interface StoryWrapperProps {
  children: ReactNode;
  theme: PreviewTheme;
}

type Control<T> = { label?: string } & ([T] extends [string]
  ? { type: "select"; options: readonly T[] } | { type: "text" | "color" }
  : [T] extends [boolean]
    ? { type: "boolean" }
    : [T] extends [number]
      ? { type: "number"; min?: number; max?: number; step?: number; ui?: "range" | "input" }
      : never);

type Controls<P> = { [K in keyof P & string]?: Control<NonNullable<P[K]>> };

export interface StoryDefinition<C extends ElementType> {
  component: C;
  title: string;
  category?: string;
  slug?: string;
  id?: string;
  description?: string;
  order?: number;
  controls?: Controls<ComponentProps<C>>;
  wrapper?: ComponentType<StoryWrapperProps>;
}

export interface StoryVariant<C extends ElementType> {
  name?: string;
  props: ComponentProps<C> & SerializableProps;
  render?: ComponentType<ComponentProps<C>>;
}

export function defineStory<C extends ElementType>(
  definition: StoryDefinition<C>,
): StoryDefinition<C> {
  return definition;
}
