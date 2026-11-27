<script setup lang="ts">
const route = useRoute()
</script>

<template>
  <DocsCopyButton :path="route.path" />
</template>
