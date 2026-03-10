import { userService } from "@/services/userService";
import type { UserState } from "@/types/api.types";
import { create } from "zustand";
import { useAuthStore } from "./authStore";
import { toast } from "sonner";


export const useUserStore = create<UserState>((set, get) => ({
  updateAvatarUrl: async (formData) => {
    try {
      const { user, setUser } = useAuthStore.getState();
      const data = await userService.uploadAvatar(formData);

      if (user) {
        setUser({
          ...user,
          avatarUrl: data.avatarUrl,
        });
      }
    } catch (error) {
      console.error("Error while updating avatar URL", error);
      toast.error("Failed to update avatar. Please try again.");
    }
  },
}));