package com.solimananas.zad;

import android.content.ContentProvider;
import android.content.ContentValues;
import android.content.Context;
import android.database.Cursor;
import android.database.MatrixCursor;
import android.net.Uri;
import android.os.ParcelFileDescriptor;
import android.provider.OpenableColumns;
import java.io.File;
import java.io.FileNotFoundException;

// A non-exported provider serves only completed notification sounds. It cannot
// open arbitrary paths, write files or expose the user's original filenames.
public final class ZadAdhanProvider extends ContentProvider {
    static File sound(Context context, String key) {
        if (key == null || !key.matches("zad_local_[a-f0-9]{32}_(off|mishary|shaarawi)"))
            throw new IllegalArgumentException("Invalid Adhan key");
        return new File(new File(context.getNoBackupFilesDir(), "adhan"), key + ".wav");
    }
    @Override public boolean onCreate() { return true; }
    @Override public String getType(Uri uri) { return "audio/wav"; }
    @Override public ParcelFileDescriptor openFile(Uri uri, String mode) throws FileNotFoundException {
        if (!"r".equals(mode)) throw new FileNotFoundException();
        return ParcelFileDescriptor.open(sound(getContext(), uri.getLastPathSegment()), ParcelFileDescriptor.MODE_READ_ONLY);
    }
    @Override public Cursor query(Uri uri, String[] columns, String selection, String[] args, String order) {
        File f = sound(getContext(), uri.getLastPathSegment());
        if (columns == null) columns = new String[]{OpenableColumns.DISPLAY_NAME, OpenableColumns.SIZE};
        MatrixCursor cursor = new MatrixCursor(columns);
        if (f.isFile()) {
            MatrixCursor.RowBuilder row = cursor.newRow();
            for (String col : columns) {
                if (OpenableColumns.DISPLAY_NAME.equals(col)) row.add(f.getName());
                else if (OpenableColumns.SIZE.equals(col)) row.add(f.length());
                else row.add(null);
            }
        }
        return cursor;
    }
    @Override public Uri insert(Uri uri, ContentValues values) { throw new UnsupportedOperationException(); }
    @Override public int update(Uri uri, ContentValues values, String where, String[] args) { throw new UnsupportedOperationException(); }
    @Override public int delete(Uri uri, String where, String[] args) { throw new UnsupportedOperationException(); }
}
