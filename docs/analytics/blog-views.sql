SELECT
  toString(properties.blog_view) AS view_id,
  min(timestamp) AS started,
  formatDateTime(min(timestamp), '%Y-%m-%d', 'Asia/Seoul') AS day,
  any(distinct_id) AS visitor,
  any(properties.$session_id) AS session_id,
  any(properties.path) AS path,
  any(properties.kind) AS kind,
  any(properties.source) AS source,
  any(properties.medium) AS medium,
  any(properties.campaign) AS campaign,
  any(properties.$geoip_country_name) AS country,
  any(properties.$device_type) AS device,
  sum(toInt64OrZero(toString(properties.seconds))) AS seconds,
  max(toInt64OrZero(toString(properties.depth))) AS depth,
  groupArrayIf(
    multiIf(
      event = 'contact_click' OR event = 'project_link_click', concat(event, ' · ', toString(properties.channel)),
      event = 'recommend_click', concat(event, ' · ', toString(properties.target)),
      event
    ), event NOT IN ('$pageview','active_time','post_scroll')) AS actions
FROM events
WHERE timestamp >= now() - INTERVAL 181 DAY
  AND properties.blog_view IS NOT NULL
GROUP BY view_id
HAVING countIf(event = '$pageview') > 0
ORDER BY started, view_id
