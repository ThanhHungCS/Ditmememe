package com.ditmememe.app;

import android.widget.*;
import android.view.*;
import android.graphics.Color;
import com.getcapacitor.*;
import com.getcapacitor.annotation.CapacitorPlugin;
import com.startapp.sdk.ads.nativead.*;
import com.startapp.sdk.adsbase.*;
import com.startapp.sdk.adsbase.adlisteners.*;
import java.util.*;

@CapacitorPlugin(name="StartAds")
public class StartAds extends Plugin {
    private StartAppAd inter;
    private StartAppNativeAd loader;
    private final List<NativeAdDetails> ads = new ArrayList<>();
    private final Map<Integer,View> views = new HashMap<>();
    private String nativeState="Chưa yêu cầu",fullState="Chưa yêu cầu";
    private String reason(Ad ad){
        String error=ad==null?null:ad.getErrorMessage();
        return error==null||error.trim().isEmpty()?"Không có phản hồi quảng cáo":error.substring(0,Math.min(150,error.length()));
    }
    private void preload(){
        fullState="Đang tải";
        inter.loadAd(new AdEventListener(){
            public void onReceiveAd(Ad ad){fullState="Đã tải";android.util.Log.i("DitAds","full ready");}
            public void onFailedToReceiveAd(Ad ad){fullState=reason(ad);android.util.Log.w("DitAds",fullState);}
        });
    }
    @PluginMethod public void status(PluginCall call){
        ui(()->{
            JSObject out=new JSObject();
            if(!BuildConfig.LIVE_ADS){
                out.put("nativeAd",nativeState);
                out.put("full",inter!=null&&inter.isReady()?"Sẵn sàng":fullState);
            }
            call.resolve(out);
        });
    }
    private int tab=-1, epoch;
    private boolean showing;
    private static final String LAST="lastAction";
    private boolean enabled(){return !BuildConfig.START_ID.isEmpty();}
    private void ui(Runnable work){getActivity().runOnUiThread(work);}
    private int px(int n){return Math.round(n*getContext().getResources().getDisplayMetrics().density);}

    @PluginMethod public void screen(PluginCall call){
        ui(()->{
            reset();
            int next=call.getInt("tab",-1);
            if(!enabled() || !String.valueOf(bridge.getWebView().getUrl()).startsWith("https://localhost/") || (next!=0 && next!=1)){call.resolve();return;}
            tab=next;
            if(inter==null){
                StartAppSDK.setTestAdsEnabled(!BuildConfig.LIVE_ADS);
                StartAppSDK.init(getContext(),BuildConfig.START_ID,false);
                StartAppAd.disableSplash();
                StartAppAd.disableAutoInterstitial();
                android.util.Log.i("DitAds","test="+(!BuildConfig.LIVE_ADS));
                inter=new StartAppAd(getActivity());
                preload();
            }
            int count=Math.min(5,call.getInt("count",0));
            if(count<=0){call.resolve();return;}
            int token=epoch;
            nativeState="Đang tải";
            loader=new StartAppNativeAd(getActivity());
            boolean started=loader.loadAd(new NativeAdPreferences().setAdsNumber(count).setAutoBitmapDownload(true),new AdEventListener(){
                public void onFailedToReceiveAd(Ad ad){if(token==epoch)nativeState=reason(ad);android.util.Log.w("DitAds",nativeState);call.resolve();}
                public void onReceiveAd(Ad ad){
                    if(token!=epoch){call.resolve();return;}
                    ads.addAll(loader.getNativeAds());nativeState="Đã nhận "+ads.size()+" quảng cáo";
                    android.util.Log.i("DitAds","native count="+ads.size());
                    JSObject out=new JSObject();
                    out.put("count",Math.min(count,ads.size()));
                    call.resolve(out);
                }
            });
            if(!started){nativeState="Không khởi chạy được";call.resolve();}
        });
    }
    private View create(NativeAdDetails ad){
        LinearLayout box=new LinearLayout(getActivity());
        box.setOrientation(LinearLayout.VERTICAL);
        box.setBackgroundColor(Color.rgb(244,247,252));
        box.setPadding(px(8),px(5),px(8),px(5));
        TextView label=new TextView(getActivity());
        label.setText("Quảng cáo · Start.io");
        label.setTextSize(12);
        label.setTextColor(Color.DKGRAY);
        box.addView(label);
        ImageView image=new ImageView(getActivity());
        image.setImageBitmap(ad.getImageBitmap());
        box.addView(image,new LinearLayout.LayoutParams(-1,0,1));
        TextView title=new TextView(getActivity());
        title.setText(ad.getTitle());
        title.setMaxLines(2);
        title.setTextColor(Color.BLACK);
        box.addView(title);
        Button cta=new Button(getActivity());
        cta.setText(ad.getCallToAction());
        box.addView(cta);
        bridge.getWebView().addView(box,new ViewGroup.LayoutParams(1,1));
        ad.registerViewForInteraction(box,Collections.singletonList(cta));
        return box;
    }
    @PluginMethod public void position(PluginCall call){
        ui(()->{
            int i=call.getInt("index",-1);
            if(i>=0 && i<ads.size() && call.getInt("tab",-1)==tab){
                View v=views.get(i);
                if(v==null){v=create(ads.get(i));views.put(i,v);}
                int x=px(call.getInt("x",0)),y=px(call.getInt("y",0));
                int w=px(call.getInt("width",0)),h=px(210);
                v.measure(View.MeasureSpec.makeMeasureSpec(w,View.MeasureSpec.EXACTLY),View.MeasureSpec.makeMeasureSpec(h,View.MeasureSpec.EXACTLY));
                v.setLayoutParams(new AbsoluteLayout.LayoutParams(w,h,x,y));
            }
            call.resolve();
        });
    }
    private void reset(){
        tab=-1;epoch++;
        for(int i:views.keySet()){
            ads.get(i).unregisterView();
            bridge.getWebView().removeView(views.get(i));
        }
        views.clear();ads.clear();
    }
    @Override protected void handleOnDestroy(){reset();}
    @PluginMethod public void action(PluginCall call){
        ui(()->{
            call.resolve();
            if(tab<0 || tab!=call.getInt("tab",-1)||showing||inter==null||!getActivity().hasWindowFocus())return;
            String kind=call.getString("kind","");
            if(!kind.equals("save")&&!kind.equals(tab==0?"download":"copy"))return;
            android.content.SharedPreferences prefs=getContext().getSharedPreferences("startads",0);
            if(System.currentTimeMillis()-prefs.getLong(LAST,0)<1000L*Math.max(0,call.getInt("seconds",180)))return;
            if(!inter.isReady()){preload();return;}
            if(Math.random()>=call.getInt("percent",35)/100.0)return;
            showing=true;
            boolean ok=inter.showAd(new AdDisplayListener(){
                public void adDisplayed(Ad ad){prefs.edit().putLong(LAST,System.currentTimeMillis()).apply();}
                public void adClicked(Ad ad){}
                public void adHidden(Ad ad){showing=false;if(tab>=0)preload();}
                public void adNotDisplayed(Ad ad){showing=false;}
            });
            if(!ok)showing=false;
        });
    }
}



