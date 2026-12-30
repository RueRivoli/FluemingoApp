<script setup lang="ts">
// Parent of every /admin/* page: shared layout, auth guard and admin check.
// The check only decides what is displayed: the database refuses drafts and
// saves to anyone who is not an admin.
import AdminMessage from "~/components/admin/AdminMessage.vue";
import BaseButton from "~/components/base/BaseButton.vue";
import { navigateTo } from "#imports";
import { useUserStore } from "~/stores/user";
import { HOME_PATH } from "~/utils/constants";

definePageMeta({ layout: "app", middleware: "auth" });

const userStore = useUserStore();
</script>

<template>
  <div>
    <NuxtPage v-if="userStore.isAdmin" />
    <p v-else-if="!userStore.isProfileSettled" class="mt-8 text-text-light" role="status">
      Loading…
    </p>
    <!-- Not "access denied": the role is unknown when the profile failed to load. -->
    <AdminMessage
      v-else-if="userStore.loadError && !userStore.profile"
      icon="fa-regular fa-triangle-exclamation"
      tone="error"
      title="Your profile could not be loaded"
      text="Check your connection, then try again."
    >
      <BaseButton @click="userStore.fetchProfile()">Try again</BaseButton>
    </AdminMessage>
    <AdminMessage
      v-else
      icon="fa-regular fa-lock"
      title="This page is for admins only"
      text="Your account does not have access to the back office."
    >
      <BaseButton @click="navigateTo(HOME_PATH)">Back to Home</BaseButton>
    </AdminMessage>
  </div>
</template>
