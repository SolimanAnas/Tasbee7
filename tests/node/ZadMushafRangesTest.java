package com.solimananas.zad;

import java.io.File;
import java.io.InputStream;
import java.nio.file.Files;
import java.util.Arrays;

/** Real random-access bytes, without an Android emulator or any network audio. */
public final class ZadMushafRangesTest {
    private static void check(boolean result,String message){if(!result)throw new AssertionError(message);}
    private static void test(File file,byte[] bytes,String header,int start,int end,boolean partial)throws Exception {
        ZadMushafRanges r=ZadMushafRanges.parse(header,bytes.length);
        check(r.start==start&&r.end==end&&r.partial==partial,"range metadata: "+header);
        check(r.length()==end-start+1,"length: "+header);
        try(InputStream in=r.open(file)) {check(Arrays.equals(in.readAllBytes(),Arrays.copyOfRange(bytes,start,end+1)),"bounded and positioned bytes: "+header);check(in.read()==-1,"EOF: "+header);}
    }
    public static void main(String[] args)throws Exception {
        byte[] bytes=new byte[4096];for(int i=0;i<bytes.length;i++)bytes[i]=(byte)(i%251);
        File file=File.createTempFile("zad-offline-range-",".bin");
        try {
            Files.write(file.toPath(),bytes);
            test(file,bytes,null,0,4095,false);
            test(file,bytes,"bytes=0-0",0,0,true);
            test(file,bytes,"bytes=123-138",123,138,true);
            test(file,bytes,"bytes=2048-",2048,4095,true);
            test(file,bytes,"bytes=-160",3936,4095,true);
            test(file,bytes,"bytes=4000-9999",4000,4095,true);
            for(String invalid:new String[]{"bytes=-0","bytes=-","bytes=4096-","bytes=10-2","bytes=0-1,8-9","bytes=999999999999999999999-"}){
                try {ZadMushafRanges.parse(invalid,bytes.length);throw new AssertionError("accepted "+invalid);}catch(IllegalArgumentException expected){}
            }
            System.out.println("Native audio byte ranges: full, seek, bounded, suffix, clamp and invalid passed");
        }finally{Files.deleteIfExists(file.toPath());}
    }
}
