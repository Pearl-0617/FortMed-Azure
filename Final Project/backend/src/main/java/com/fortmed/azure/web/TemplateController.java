package com.fortmed.azure.web;

import static com.fortmed.azure.config.ApiException.bad;
import static com.fortmed.azure.config.ApiException.notFound;

import com.fortmed.azure.model.Enums.Topic;
import com.fortmed.azure.model.ResponseTemplate;
import com.fortmed.azure.repo.TemplateRepo;
import com.fortmed.azure.service.ActivityLogService;
import java.util.List;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;

/** FR-019, FR-020: approved response templates. */
@RestController
@RequestMapping("/api/templates")
public class TemplateController {
    private final TemplateRepo repo;
    private final ActivityLogService log;
    public TemplateController(TemplateRepo repo, ActivityLogService log) { this.repo = repo; this.log = log; }

    record Req(String title, Topic topic, String body, Boolean approved) {}

    @GetMapping public List<ResponseTemplate> list() { return repo.findAll(); }

    @PostMapping @Transactional
    public ResponseTemplate create(@RequestBody Req r) { return save(new ResponseTemplate(), r, "created"); }

    @PutMapping("/{id}") @Transactional
    public ResponseTemplate edit(@PathVariable Long id, @RequestBody Req r) {
        return save(repo.findById(id).orElseThrow(() -> notFound("Template not found.")), r, "updated");
    }

    private ResponseTemplate save(ResponseTemplate t, Req r, String action) {
        if (r.title() == null || r.title().isBlank() || r.body() == null || r.body().isBlank() || r.topic() == null)
            throw bad("Enter the title, topic, and reply text.");
        t.title = r.title().trim(); t.topic = r.topic(); t.body = r.body().trim();
        t.approved = r.approved() == null || r.approved();
        repo.save(t);
        log.log("TEMPLATE", t.id, action, null, null, t.title);
        return t;
    }
}
