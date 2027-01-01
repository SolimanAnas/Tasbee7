package com.solimananas.zad;

import java.io.File;
import java.io.FileInputStream;
import java.io.IOException;
import java.io.InputStream;

/** Single HTTP byte ranges for offline audio. Kept independent of Android for JVM tests. */
final class ZadMushafRanges {
    final long start, end, total;
    final boolean partial;
    private ZadMushafRanges(long start, long end, long total, boolean partial) {
        this.start=start; this.end=end; this.total=total; this.partial=partial;
    }
    static ZadMushafRanges parse(String value,long total) {
        if(total<=0)throw new IllegalArgumentException("Empty recording");
        if(value==null)return new ZadMushafRanges(0,total-1,total,false);
        if(!value.matches("bytes=[0-9]*-[0-9]*"))throw new IllegalArgumentException("Invalid range");
        String[] parts=value.substring(6).split("-",-1);
        long start,end;
        if(parts[0].isEmpty()) {
            long suffix=Long.parseLong(parts[1]);
            if(suffix<=0)throw new IllegalArgumentException("Empty suffix");
            start=Math.max(0,total-suffix);end=total-1;
        } else {
            start=Long.parseLong(parts[0]);
            end=parts[1].isEmpty()?total-1:Math.min(total-1,Long.parseLong(parts[1]));
        }
        if(start>=total||end<start)throw new IllegalArgumentException("Unsatisfiable range");
        return new ZadMushafRanges(start,end,total,true);
    }
    long length(){return end-start+1;}
    String contentRange(){return "bytes "+start+"-"+end+"/"+total;}
    InputStream open(File file) throws IOException {
        FileInputStream input=new FileInputStream(file);
        try {input.getChannel().position(start);}
        catch(IOException e){input.close();throw e;}
        return new InputStream(){
            long remaining=length();
            @Override public int read() throws IOException {if(remaining==0)return -1;int v=input.read();if(v>=0)remaining--;return v;}
            @Override public int read(byte[] b,int off,int len)throws IOException {
                if(len==0)return 0;if(remaining==0)return -1;
                int n=input.read(b,off,(int)Math.min(len,remaining));if(n>0)remaining-=n;return n;
            }
            @Override public long skip(long n)throws IOException {if(n<=0)return 0;long skipped=input.skip(Math.min(n,remaining));remaining-=skipped;return skipped;}
            @Override public int available()throws IOException{return (int)Math.min(remaining,input.available());}
            @Override public void close()throws IOException{input.close();}
        };
    }
}
