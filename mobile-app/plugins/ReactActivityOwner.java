package com.remi.cookbook.v4;

import java.lang.ref.WeakReference;

/** Main thread only. Expo queues delegate callbacks per Activity, but RN shares one host. */
final class ReactActivityOwner {
  private static WeakReference<Object> resumed = new WeakReference<>(null);

  static void resume(Object activity) {
    resumed = new WeakReference<>(activity);
  }

  static boolean release(Object activity) {
    if (resumed.get() != activity) return false;
    resumed.clear();
    return true;
  }

  private ReactActivityOwner() {}
}
