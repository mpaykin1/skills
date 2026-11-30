package meta.repair;
import com.google.gson.*;
import java.io.*;
import java.nio.charset.StandardCharsets;
import java.util.*;
import static eu.iv4xr.framework.Iv4xrEDSL.*;
import static nl.uu.cs.aplib.AplibEDSL.*;
import static eu.iv4xr.framework.mainConcepts.ObservationEvent.*;
import eu.iv4xr.framework.mainConcepts.*;
import nl.uu.cs.aplib.agents.State;
import nl.uu.cs.aplib.environments.NullEnvironment;

public class AgentRepair {
  static final Gson gson=new Gson();
  static class BrowserEnv extends NullEnvironment implements AutoCloseable {
    final Process child; final BufferedReader in; final PrintWriter out;
    JsonObject observation; final Map<String,Integer> visits=new HashMap<>();
    BrowserEnv(String bridge,String adapter) throws IOException {
      child=new ProcessBuilder("node",bridge,adapter).redirectError(ProcessBuilder.Redirect.INHERIT).start();
      in=new BufferedReader(new InputStreamReader(child.getInputStream(),StandardCharsets.UTF_8));
      out=new PrintWriter(new OutputStreamWriter(child.getOutputStream(),StandardCharsets.UTF_8),true);
      try{readObservation();}catch(RuntimeException e){close();throw e;}
    }
    JsonObject receive(){try{String s=in.readLine();if(s==null)throw new IllegalStateException("bridge ended without response");return JsonParser.parseString(s).getAsJsonObject();}catch(IOException e){throw new UncheckedIOException(e);}}
    void readObservation(){JsonObject r=receive();if(!"observation".equals(r.get("type").getAsString()))throw new IllegalStateException(r.toString());observation=r;}
    void request(JsonObject r){out.println(gson.toJson(r));if(out.checkError())throw new IllegalStateException("bridge write failed");}
    boolean goal(){return observation.get("goal").getAsBoolean();}
    boolean oracle(){return observation.get("oracle").getAsBoolean();}
    JsonArray actions(){return observation.getAsJsonArray("actions");}
    String key(String id){return observation.get("stateKey").getAsString()+"\u0000"+id;}
    void advance(){
      if(goal()||actions().size()==0)return;
      String best=null;int count=Integer.MAX_VALUE;double priority=-Double.MAX_VALUE;
      for(JsonElement el:actions()){
        JsonObject a=el.getAsJsonObject();String id=a.get("id").getAsString();int n=visits.getOrDefault(key(id),0);double p=a.get("priority").getAsDouble();
        if(n<count||(n==count&&p>priority)){best=id;count=n;priority=p;}
      }
      visits.merge(key(best),1,Integer::sum);JsonObject req=new JsonObject();req.addProperty("op","act");req.addProperty("id",best);request(req);readObservation();
    }
    JsonObject finish(String status){JsonObject r=new JsonObject();r.addProperty("op","finish");r.addProperty("status",status);request(r);JsonObject result=receive();if(!"result".equals(result.get("type").getAsString()))throw new IllegalStateException(result.toString());return result;}
    public void close(){out.close();if(child.isAlive()){try{if(!child.waitFor(12,java.util.concurrent.TimeUnit.SECONDS))child.destroyForcibly();}catch(InterruptedException e){Thread.currentThread().interrupt();child.destroyForcibly();}}}
  }
  static class GameState extends State {@Override public BrowserEnv env(){return (BrowserEnv)super.env();}}
  public static void main(String[] args) throws Exception {
    if(args.length!=3)throw new IllegalArgumentException("bridge.mjs adapter.mjs maxSteps");int max=Integer.parseInt(args[2]);if(max<1||max>1000)throw new IllegalArgumentException("maxSteps 1..1000");
    try(BrowserEnv env=new BrowserEnv(args[0],args[1])){
      var agent=new TestAgent().attachState(new GameState()).attachEnvironment(env);
      var collector=new TestDataCollector();
      var tactic=action("explore observed game").do1((GameState s)->{s.env().advance();return s;}).lift();
      var goal=testgoal("reach approved goal").toSolve((GameState s)->s.env().goal()).withTactic(tactic)
        .oracle(agent,(GameState s)->assertTrue_("game","independent goal invariant",s.env().oracle())).lift();
      agent.setTestDataCollector(collector).setGoal(goal);
      int steps=0;
      // Even an initially reached goal must run the agent oracle at least once.
      while(steps<max&&!goal.getStatus().success()){
        if(!env.goal()&&env.actions().size()==0)break;
        agent.update();steps++;
      }
      boolean reached=goal.getStatus().success()&&env.goal();
      String status=reached?(collector.getNumberOfFailVerdictsSeen()==0&&collector.getNumberOfPassVerdictsSeen()>0?"goal_reached":"goal_oracle_failed"):(env.actions().size()==0?"no_observed_actions":"budget_or_goal_not_reached");
      JsonObject result=env.finish(status);result.addProperty("steps",steps);System.out.println(gson.toJson(result));if(!status.equals("goal_reached"))throw new IllegalStateException(status);
    }
  }
}
