package app.digihub

import android.content.Context
import androidx.work.BackoffPolicy
import androidx.work.Constraints
import androidx.work.CoroutineWorker
import androidx.work.ExistingPeriodicWorkPolicy
import androidx.work.ExistingWorkPolicy
import androidx.work.NetworkType
import androidx.work.PeriodicWorkRequestBuilder
import androidx.work.OneTimeWorkRequestBuilder
import androidx.work.WorkManager
import androidx.work.WorkerParameters
import org.json.JSONArray
import org.json.JSONObject
import java.util.concurrent.TimeUnit

class DigiHubSyncWorker(
    appContext: Context,
    params: WorkerParameters
) : CoroutineWorker(appContext, params) {
    override suspend fun doWork(): Result {
        return try {
            val auth = SupabaseRest(applicationContext)
            val session = auth.restoreSession() ?: return Result.success()

            val plannerPrefs = applicationContext.getSharedPreferences("digihub_planner", Context.MODE_PRIVATE)
            val localTasks = JSONArray(plannerPrefs.getString("tasks", "[]") ?: "[]")
            val localSessions = JSONArray(plannerPrefs.getString("study_sessions", "[]") ?: "[]")
            val deletedTasksArray = JSONArray(plannerPrefs.getString("deleted_planner_ids", "[]") ?: "[]")
            val deletedTasks = (0 until deletedTasksArray.length()).map { deletedTasksArray.getString(it) }

            val merged = auth.syncPlannerAndSessions(session, localTasks, localSessions, deletedTasks)
            plannerPrefs.edit()
                .putString("tasks", merged.getJSONArray("tasks").toString())
                .putString("study_sessions", merged.getJSONArray("sessions").toString())
                .remove("deleted_planner_ids")
                .apply()

            val calendarPrefs = applicationContext.getSharedPreferences("digihub_calendar", Context.MODE_PRIVATE)
            val localEvents = JSONArray(calendarPrefs.getString("events", "[]") ?: "[]")
            val deletedEventsArray = JSONArray(calendarPrefs.getString("deleted_event_ids", "[]") ?: "[]")
            val deletedEvents = (0 until deletedEventsArray.length()).map { deletedEventsArray.getString(it) }
            val mergedEvents = auth.syncCalendarEvents(session, localEvents, deletedEvents)
            calendarPrefs.edit()
                .putString("events", mergedEvents.toString())
                .remove("deleted_event_ids")
                .apply()

            Result.success()
        } catch (_: Exception) {
            if (runAttemptCount >= 5) Result.failure() else Result.retry()
        }
    }
}

object DigiHubSyncScheduler {
    private const val PERIODIC_WORK = "digihub-cloud-sync-periodic"
    private const val IMMEDIATE_WORK = "digihub-cloud-sync-immediate"

    private fun constraints() = Constraints.Builder()
        .setRequiredNetworkType(NetworkType.CONNECTED)
        .build()

    fun schedule(context: Context) {
        val request = PeriodicWorkRequestBuilder<DigiHubSyncWorker>(6, TimeUnit.HOURS)
            .setConstraints(constraints())
            .setBackoffCriteria(BackoffPolicy.EXPONENTIAL, 30, TimeUnit.SECONDS)
            .build()
        WorkManager.getInstance(context).enqueueUniquePeriodicWork(
            PERIODIC_WORK,
            ExistingPeriodicWorkPolicy.KEEP,
            request
        )
    }

    fun requestNow(context: Context) {
        val request = OneTimeWorkRequestBuilder<DigiHubSyncWorker>()
            .setConstraints(constraints())
            .setBackoffCriteria(BackoffPolicy.EXPONENTIAL, 30, TimeUnit.SECONDS)
            .build()
        WorkManager.getInstance(context).enqueueUniqueWork(
            IMMEDIATE_WORK,
            ExistingWorkPolicy.KEEP,
            request
        )
    }
}
