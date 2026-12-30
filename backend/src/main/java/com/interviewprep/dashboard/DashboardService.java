package com.interviewprep.dashboard;

import com.interviewprep.linkedin.InboxService;
import com.interviewprep.questions.QuestionBank;
import com.interviewprep.shared.RecordStore;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@Transactional
public class DashboardService {
  private final RecordStore store;
  private final QuestionBank bank;
  private final InboxService inbox;

  private final JdbcTemplate jdbc;

  DashboardService(JdbcTemplate jdbc, RecordStore store, QuestionBank bank, InboxService inbox) {
    this.jdbc = jdbc;
    this.store = store;
    this.bank = bank;
    this.inbox = inbox;
  }

  public Object weakTopics() {
    return store.rows(
        """
select jsonb_build_object('name',concat_ws(' / ',a.snapshot->>'technology',a.snapshot->>'topic'),
'attempts',count(*),'percent',round(avg(100*(r->>'score')::numeric/(r->>'maxScore')::numeric),1))
from record t join attempt a on t.id=a.test
cross join lateral jsonb_array_elements(t.data->'evaluation'->'results') r
where t.owner=? and t.kind='tests' and r->>'testQuestionId'=a.id::text
group by a.snapshot->>'technology',a.snapshot->>'topic'
having avg(100*(r->>'score')::numeric/(r->>'maxScore')::numeric)<60
order by avg((r->>'score')::numeric/(r->>'maxScore')::numeric)
""",
        store.ownerId());
  }

  public Object dashboard() {
    jdbc.update(
        "update record set"
            + " data=data||jsonb_build_object('status','EXPIRED','submitted',data->'deadline')"
            + " where kind='tests' and owner=? and data->>'status'='ACTIVE' and"
            + " (data->>'deadline')::bigint<=?",
        store.ownerId(),
        System.currentTimeMillis());
    return store.object(
        "questions",
        bank.all(),
        "weakTopics",
        weakTopics(),
        "nodes",
        jdbc.queryForList(
            """
            select n.*, (p.data->>'completed')::boolean as completed from node n
            left join record p on p.kind='topic:'||n.id and p.owner=? order by n.id
            """,
            store.ownerId()),
        "tests",
        store.rows(
            "select (data-'evaluation')||jsonb_build_object('id',id) from record where kind='tests'"
                + " and owner=? order by id desc",
            store.ownerId()),
        "projects",
        store.list("projects"),
        "inbox",
        inbox.savedPosts(),
        "revisions",
        jdbc.queryForList("select * from revision order by due"));
  }
}
