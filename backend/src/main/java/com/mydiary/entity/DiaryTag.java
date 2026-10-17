package com.mydiary.entity;

import jakarta.persistence.*;
import java.util.ArrayList;
import java.util.List;

@Entity
@Table(name = "diary_tags", uniqueConstraints = {
    @UniqueConstraint(columnNames = {"user_id", "name"})
})
public class DiaryTag {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "user_id", nullable = false)
    private User user;

    @Column(nullable = false)
    private String name;

    @ManyToMany(mappedBy = "tags")
    private List<DiaryEntry> entries = new ArrayList<>();

    public DiaryTag() {}

    public DiaryTag(User user, String name) {
        this.user = user;
        this.name = name;
    }

    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }

    public User getUser() { return user; }
    public void setUser(User user) { this.user = user; }

    public String getName() { return name; }
    public void setName(String name) { this.name = name; }

    public List<DiaryEntry> getEntries() { return entries; }
    public void setEntries(List<DiaryEntry> entries) { this.entries = entries; }
}
