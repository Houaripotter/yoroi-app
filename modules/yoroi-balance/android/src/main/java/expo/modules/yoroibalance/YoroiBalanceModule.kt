// Balance YOROI (6 decembre 2026) : ecoute en Bluetooth les annonces d'une balance Xiaomi
// (Mi Body Composition Scale 2 : service 0x181B ; Mi Scale 2 : service 0x181D). Aucun appairage.
// Le decodage est fait en TypeScript (lib/v2/balance/xiaomi.ts).
package expo.modules.yoroibalance

import android.annotation.SuppressLint
import android.bluetooth.BluetoothManager
import android.bluetooth.le.ScanCallback
import android.bluetooth.le.ScanResult
import android.bluetooth.le.ScanSettings
import android.content.Context
import android.os.ParcelUuid
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition

class YoroiBalanceModule : Module() {
  private val services = listOf(
    "181b" to ParcelUuid.fromString("0000181b-0000-1000-8000-00805f9b34fb"),
    "181d" to ParcelUuid.fromString("0000181d-0000-1000-8000-00805f9b34fb")
  )
  private var rappel: ScanCallback? = null

  override fun definition() = ModuleDefinition {
    Name("YoroiBalance")
    Events("mesure", "etat")

    Function("demarrer") { demarrer() }
    Function("arreter") { arreter() }
  }

  @SuppressLint("MissingPermission")
  private fun demarrer() {
    val ctx = appContext.reactContext ?: return
    val manager = ctx.getSystemService(Context.BLUETOOTH_SERVICE) as? BluetoothManager
    val adaptateur = manager?.adapter
    if (adaptateur == null) { sendEvent("etat", mapOf("etat" to "absent")); return }
    if (!adaptateur.isEnabled) { sendEvent("etat", mapOf("etat" to "eteint")); return }
    val scanner = adaptateur.bluetoothLeScanner ?: run { sendEvent("etat", mapOf("etat" to "eteint")); return }
    if (rappel != null) return
    val cb = object : ScanCallback() {
      override fun onScanResult(type: Int, r: ScanResult) {
        val rec = r.scanRecord ?: return
        for ((nom, uuid) in services) {
          val d = rec.getServiceData(uuid) ?: continue
          val hex = d.joinToString("") { String.format("%02x", it) }
          sendEvent("mesure", mapOf("service" to nom, "donnees" to hex, "appareil" to r.device.address, "signal" to r.rssi))
        }
      }
      override fun onScanFailed(code: Int) { sendEvent("etat", mapOf("etat" to "refuse")) }
    }
    try {
      scanner.startScan(null, ScanSettings.Builder().setScanMode(ScanSettings.SCAN_MODE_LOW_LATENCY).build(), cb)
      rappel = cb
      sendEvent("etat", mapOf("etat" to "pret"))
    } catch (e: SecurityException) {
      sendEvent("etat", mapOf("etat" to "refuse"))
    }
  }

  @SuppressLint("MissingPermission")
  private fun arreter() {
    val ctx = appContext.reactContext ?: return
    val manager = ctx.getSystemService(Context.BLUETOOTH_SERVICE) as? BluetoothManager
    val cb = rappel ?: return
    try { manager?.adapter?.bluetoothLeScanner?.stopScan(cb) } catch (_: SecurityException) {}
    rappel = null
  }
}
