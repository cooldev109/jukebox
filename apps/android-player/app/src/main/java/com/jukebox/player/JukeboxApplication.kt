package com.jukebox.player

import android.app.Application
import com.jukebox.player.data.AppDatabase

class JukeboxApplication : Application() {

    lateinit var database: AppDatabase
        private set

    override fun onCreate() {
        super.onCreate()
        instance = this
        database = AppDatabase.getInstance(this)
    }

    companion object {
        lateinit var instance: JukeboxApplication
            private set
    }
}
