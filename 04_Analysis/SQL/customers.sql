-- Mutually exclusive audit. Retain repeated lines within invoices (no line key).
create table audit as
select *, case
 when sheet=0 and InvoiceDate >= date '2010-12-01' then '01 repeated sheet coverage'
 when InvoiceDate >= date '2011-12-09' then '02 partial final day'
 when Country <> 'United Kingdom' then '03 overseas'
 when Invoice ilike 'C%' or Quantity<=0 then '04 cancellation or nonpositive units'
 when "Customer ID" is null then '05 anonymous'
 when not regexp_full_match(StockCode,'[0-9]{5}[A-Za-z]*') then '06 nonstandard SKU'
 when Price<=0 then '07 nonpositive price'
 else '08 merchandise' end as reason
from source_lines;

create table invoices as
select "Customer ID"::integer id, Invoice, min(InvoiceDate)::date as d,
 sum(Quantity)::bigint units, sum(Quantity * Price::decimal(14,4)) as gbp
from audit where reason='08 merchandise' group by 1,2;

create table days as
select id,d,sum(units)::bigint units,sum(gbp) gbp,count(*) invoices,
 row_number() over(partition by id order by d) as visit
from invoices group by id,d;

create table buyers as
select a.id,a.d as first_day,a.units,a.gbp as basket,b.d-a.d as gap,
 date '2011-12-08'-a.d as followup
from days a left join days b on a.id=b.id and b.visit=2 where a.visit=1;

-- No information after the snapshot enters the segment definition.
create table scores as
with windows as (
 select t.cut,d.id,t.cut-max(d.d) as r,count(*) as f,sum(d.gbp) as m,
 sum(d.invoices) as orders,b.units,b.first_day
 from days d join buyers b using(id)
 cross join (values(date '2011-09-09'),(date '2011-12-08')) t(cut)
 where d.d between t.cut-364 and t.cut group by t.cut,d.id,b.units,b.first_day
)
select *,case when units>=1000 then 'Wholesale proxy'
 when f>=3 and r<=90 then 'Core'
 when f>=2 and r>90 then 'At risk'
 when first_day>=cut-29 and f=1 then 'New'
 when m/orders>=300 and f<=2 then 'Large basket'
 else 'Other' end as segment
from windows;
