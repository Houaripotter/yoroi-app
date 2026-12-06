// 6 decembre 2026 : dit si des ecouteurs ou un casque sont branches (fil, USB, Bluetooth). Aucune permission.
package expo.modules.yoroiaudio

import android.content.Context
import android.media.AudioDeviceInfo
import android.media.AudioManager
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition

class YoroiAudioModule : Module() {
  override fun definition() = ModuleDefinition {
    Name("YoroiAudio")

    Function("ecouteursBranches") {
      val ctx = appContext.reactContext ?: return@Function false
      val am = ctx.getSystemService(Context.AUDIO_SERVICE) as? AudioManager ?: return@Function false
      val types = mutableSetOf(
        AudioDeviceInfo.TYPE_WIRED_HEADSET,
        AudioDeviceInfo.TYPE_WIRED_HEADPHONES,
        AudioDeviceInfo.TYPE_BLUETOOTH_A2DP,
        AudioDeviceInfo.TYPE_USB_HEADSET
      )
      if (android.os.Build.VERSION.SDK_INT >= 31) {
        types.add(AudioDeviceInfo.TYPE_BLE_HEADSET)
      }
      am.getDevices(AudioManager.GET_DEVICES_OUTPUTS).any { types.contains(it.type) }
    }
  }
}
