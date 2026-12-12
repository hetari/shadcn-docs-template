<script setup lang="ts">
// Keep this path relative: the preview follows it to read the cva variant options.
import type { ButtonVariants } from "../ui/button";

type Props = {
  variant?: ButtonVariants["variant"];
  size?: ButtonVariants["size"];
  label?: string;
  disabled?: boolean;
};

withDefaults(defineProps<Props>(), {
  variant: "outline",
  size: "default",
  label: "Button",
  disabled: false,
});
</script>

<template>
  <Button :variant :size :disabled>
    {{ label }}
  </Button>
</template>
