package kr.curielle;

import android.content.*;
import android.database.*;
import android.net.Uri;
import android.os.ParcelFileDescriptor;
import android.provider.OpenableColumns;
import java.io.*;

// Only the system camera intent receives a temporary grant for this one file.
public final class ShotProvider extends ContentProvider {
    static final Uri URI=Uri.parse("content://kr.curielle.photos/capture.jpg");
    private File file(){return new File(getContext().getCacheDir(),"shots/capture.jpg");}
    public boolean onCreate(){return true;}
    public String getType(Uri uri){return URI.equals(uri)?"image/jpeg":null;}
    public ParcelFileDescriptor openFile(Uri uri,String mode) throws FileNotFoundException{
        if(!URI.equals(uri))throw new FileNotFoundException();
        return ParcelFileDescriptor.open(file(),ParcelFileDescriptor.parseMode(mode));
    }
    public Cursor query(Uri uri,String[] projection,String selection,String[] args,String order){
        if(!URI.equals(uri))return null;
        if(projection==null)projection=new String[]{OpenableColumns.DISPLAY_NAME,OpenableColumns.SIZE};
        MatrixCursor cursor=new MatrixCursor(projection);
        MatrixCursor.RowBuilder row=cursor.newRow();
        for(String col:projection){
            if(OpenableColumns.DISPLAY_NAME.equals(col))row.add("capture.jpg");
            else if(OpenableColumns.SIZE.equals(col))row.add(file().length());
            else row.add(null);
        }
        return cursor;
    }
    public Uri insert(Uri uri,ContentValues values){throw new UnsupportedOperationException();}
    public int update(Uri uri,ContentValues values,String sel,String[] args){throw new UnsupportedOperationException();}
    public int delete(Uri uri,String sel,String[] args){throw new UnsupportedOperationException();}
}
