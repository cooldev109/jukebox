package com.jukebox.player.ui

import android.content.Intent
import android.os.Bundle
import android.view.View
import androidx.appcompat.app.AppCompatActivity
import androidx.lifecycle.lifecycleScope
import com.jukebox.player.JukeboxApplication
import com.jukebox.player.data.entities.AppConfig
import com.jukebox.player.databinding.ActivitySetupBinding
import kotlinx.coroutines.launch

class SetupActivity : AppCompatActivity() {

    private lateinit var binding: ActivitySetupBinding

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        binding = ActivitySetupBinding.inflate(layoutInflater)
        setContentView(binding.root)

        // Check if already configured
        lifecycleScope.launch {
            val configDao = JukeboxApplication.instance.database.configDao()
            val serverUrl = configDao.getValue("server_url")
            val machineKey = configDao.getValue("machine_api_key")

            if (!serverUrl.isNullOrBlank() && !machineKey.isNullOrBlank()) {
                // Already configured, go to main
                launchMain(serverUrl, machineKey)
                return@launch
            }

            // Pre-fill with saved values if any
            serverUrl?.let { binding.serverUrlInput.setText(it) }
            machineKey?.let { binding.machineKeyInput.setText(it) }
        }

        binding.connectButton.setOnClickListener {
            val serverUrl = binding.serverUrlInput.text.toString().trim()
            val machineKey = binding.machineKeyInput.text.toString().trim()

            if (serverUrl.isBlank() || machineKey.isBlank()) {
                binding.statusText.text = "Please fill in all fields"
                binding.statusText.setTextColor(getColor(com.jukebox.player.R.color.offline_red))
                return@setOnClickListener
            }

            binding.statusText.text = getString(com.jukebox.player.R.string.connecting)
            binding.statusText.setTextColor(getColor(com.jukebox.player.R.color.text_secondary))
            binding.connectButton.isEnabled = false

            lifecycleScope.launch {
                val configDao = JukeboxApplication.instance.database.configDao()
                configDao.setValue(AppConfig("server_url", serverUrl))
                configDao.setValue(AppConfig("machine_api_key", machineKey))

                // Extract machine ID from the key or store separately
                configDao.setValue(AppConfig("machine_id", machineKey))

                launchMain(serverUrl, machineKey)
            }
        }
    }

    private fun launchMain(serverUrl: String, machineKey: String) {
        val intent = Intent(this, MainActivity::class.java).apply {
            putExtra("server_url", serverUrl)
            putExtra("machine_api_key", machineKey)
        }
        startActivity(intent)
        finish()
    }
}
