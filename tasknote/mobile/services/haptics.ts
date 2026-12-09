import * as Haptics from 'expo-haptics';

export function hapticSelection() {
  void Haptics.selectionAsync().catch(() => {});
}

export function hapticSuccess() {
  void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
}

export function hapticImpact() {
  void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
}
