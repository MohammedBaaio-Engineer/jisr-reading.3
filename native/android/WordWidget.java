package app.jisr.reading;

import android.app.PendingIntent;
import android.appwidget.AppWidgetManager;
import android.appwidget.AppWidgetProvider;
import android.content.ComponentName;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.view.View;
import android.widget.RemoteViews;

import org.json.JSONArray;
import org.json.JSONObject;

/**
 * ودجت الشاشة الرئيسية: كلمة من كلماتك ومعناها ومثالها.
 * التطبيق يكتب الكلمات في SharedPreferences ("CapacitorStorage" / "jisr_widget_words")
 * عبر إضافة @capacitor/preferences، والودجت يعرضها بالتناوب.
 * يُنسخ هذا الملف إلى مشروع أندرويد بواسطة scripts/patch-android.mjs.
 */
public class WordWidget extends AppWidgetProvider {
    static final String ACTION_NEXT = "app.jisr.reading.WIDGET_NEXT";
    static final String STORE = "CapacitorStorage";
    static final String KEY = "jisr_widget_words";

    @Override
    public void onUpdate(Context ctx, AppWidgetManager mgr, int[] ids) {
        advance(ctx);
        for (int id : ids) render(ctx, mgr, id);
    }

    @Override
    public void onReceive(Context ctx, Intent intent) {
        super.onReceive(ctx, intent);
        if (ACTION_NEXT.equals(intent.getAction())) {
            advance(ctx);
            refreshAll(ctx);
        }
    }

    static void refreshAll(Context ctx) {
        AppWidgetManager mgr = AppWidgetManager.getInstance(ctx);
        int[] ids = mgr.getAppWidgetIds(new ComponentName(ctx, WordWidget.class));
        for (int id : ids) render(ctx, mgr, id);
    }

    static void advance(Context ctx) {
        SharedPreferences p = ctx.getSharedPreferences("jisr_widget", Context.MODE_PRIVATE);
        p.edit().putInt("i", p.getInt("i", -1) + 1).apply();
    }

    static void render(Context ctx, AppWidgetManager mgr, int id) {
        RemoteViews v = new RemoteViews(ctx.getPackageName(), R.layout.word_widget);
        String en = "Jisr Reading";
        String ar = "افتح التطبيق مرة واحدة لتظهر كلماتك هنا";
        String ex = "";
        String foot = "جسر القراءة";
        try {
            String raw = ctx.getSharedPreferences(STORE, Context.MODE_PRIVATE).getString(KEY, null);
            if (raw != null) {
                JSONObject o = new JSONObject(raw);
                JSONArray w = o.optJSONArray("w");
                if (w != null && w.length() > 0) {
                    int i = ctx.getSharedPreferences("jisr_widget", Context.MODE_PRIVATE).getInt("i", 0);
                    JSONArray item = w.getJSONArray(Math.floorMod(i, w.length()));
                    en = item.optString(0, en);
                    ar = item.optString(1, "");
                    ex = item.optString(2, "");
                    int due = o.optInt("due", 0);
                    foot = due > 0 ? "جسر القراءة · " + due + " للمراجعة" : "جسر القراءة";
                }
            }
        } catch (Exception e) {
            // بيانات غير صالحة: نعرض الرسالة الافتراضية
        }
        v.setTextViewText(R.id.w_en, en);
        v.setTextViewText(R.id.w_ar, ar);
        v.setTextViewText(R.id.w_ex, ex);
        v.setViewVisibility(R.id.w_ex, ex.isEmpty() ? View.GONE : View.VISIBLE);
        v.setTextViewText(R.id.w_foot, foot);

        int flags = PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE;
        Intent next = new Intent(ctx, WordWidget.class).setAction(ACTION_NEXT);
        v.setOnClickPendingIntent(R.id.w_next, PendingIntent.getBroadcast(ctx, 0, next, flags));
        Intent open = ctx.getPackageManager().getLaunchIntentForPackage(ctx.getPackageName());
        if (open != null) v.setOnClickPendingIntent(R.id.w_root, PendingIntent.getActivity(ctx, 1, open, flags));
        mgr.updateAppWidget(id, v);
    }
}
